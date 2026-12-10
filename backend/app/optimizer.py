"""OR-Tools GLOP linear programming model for the Smart Diet Cost Optimizer."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence
from ortools.linear_solver import pywraplp

from app.data_loader import FoodItem

SOLVER_STATUS_MAP: dict[int, str] = {
    pywraplp.Solver.OPTIMAL: "OPTIMAL",
    pywraplp.Solver.FEASIBLE: "FEASIBLE",
    pywraplp.Solver.INFEASIBLE: "INFEASIBLE",
    pywraplp.Solver.UNBOUNDED: "UNBOUNDED",
    pywraplp.Solver.ABNORMAL: "ABNORMAL",
    pywraplp.Solver.NOT_SOLVED: "NOT_SOLVED",
}

ZERO_UNIT_THRESHOLD = 1e-7


@dataclass(frozen=True, slots=True)
class OptimizationConstraints:
    """Dynamic nutritional and budget constraints for diet optimization."""

    min_calories: float
    max_calories: float
    min_protein: float
    max_fat: float
    max_carbs: float
    max_budget: float
    max_quantity_grams: float | None = None
    min_quantity_grams: float | None = None


@dataclass(frozen=True, slots=True)
class SelectedFoodResult:
    """One selected food item from the solver solution."""

    food_id: str
    food_name_ar: str
    quantity_grams: float
    cost: float
    calories: float
    protein: float
    carbs: float
    fat: float


@dataclass(frozen=True, slots=True)
class NutritionTotals:
    """Aggregated nutritional totals of the optimized diet."""

    calories: float
    protein: float
    fat: float
    carbs: float


@dataclass(frozen=True, slots=True)
class OptimizationResult:
    """Complete result returned by the OR-Tools GLOP solver."""

    status: str
    total_cost: float | None
    foods: list[SelectedFoodResult]
    nutrition: NutritionTotals | None


def optimize_diet(
    foods: Sequence[FoodItem],
    constraints: OptimizationConstraints,
) -> OptimizationResult:
    """Solve the minimum-cost diet LP problem using OR-Tools GLOP."""
    if not foods:
        return OptimizationResult(
            status="INFEASIBLE",
            total_cost=None,
            foods=[],
            nutrition=None,
        )

    solver = pywraplp.Solver.CreateSolver("GLOP")
    if solver is None:
        return OptimizationResult(
            status="NOT_SOLVED",
            total_cost=None,
            foods=[],
            nutrition=None,
        )

    lower_bound_units = (
        constraints.min_quantity_grams / 100.0
        if constraints.min_quantity_grams is not None
        else 0.0
    )
    upper_bound_units = (
        constraints.max_quantity_grams / 100.0
        if constraints.max_quantity_grams is not None
        else solver.infinity()
    )

    if lower_bound_units > upper_bound_units:
        return OptimizationResult(
            status="INFEASIBLE",
            total_cost=None,
            foods=[],
            nutrition=None,
        )

    # Decision variables x_i represent 100g edible units of each food item.
    variables = [
        solver.NumVar(lower_bound_units, upper_bound_units, food.food_id)
        for food in foods
    ]

    # Objective: Minimize total daily cost = sum(Cost_i * x_i)
    objective = solver.Objective()
    for food, var in zip(foods, variables):
        objective.SetCoefficient(var, food.cost_per_100g)
    objective.SetMinimization()

    # 1 & 2. Calorie bounds: min_calories <= Total Calories <= max_calories
    calories_ct = solver.Constraint(
        constraints.min_calories, constraints.max_calories, "calories_bounds"
    )
    # 3. Minimum protein: Total Protein >= min_protein
    protein_ct = solver.Constraint(
        constraints.min_protein, solver.infinity(), "min_protein"
    )
    # 4. Maximum fat: Total Fat <= max_fat
    fat_ct = solver.Constraint(-solver.infinity(), constraints.max_fat, "max_fat")
    # 5. Maximum carbs: Total Carbs <= max_carbs
    carbs_ct = solver.Constraint(
        -solver.infinity(), constraints.max_carbs, "max_carbs"
    )
    # 6. Maximum daily budget: Total Cost <= max_budget
    budget_ct = solver.Constraint(
        -solver.infinity(), constraints.max_budget, "max_budget"
    )

    for food, var in zip(foods, variables):
        calories_ct.SetCoefficient(var, food.calories_per_100g)
        protein_ct.SetCoefficient(var, food.protein_per_100g)
        fat_ct.SetCoefficient(var, food.fat_per_100g)
        carbs_ct.SetCoefficient(var, food.carbs_per_100g)
        budget_ct.SetCoefficient(var, food.cost_per_100g)

    status_code = solver.Solve()
    status = SOLVER_STATUS_MAP.get(status_code, "NOT_SOLVED")

    if status not in ("OPTIMAL", "FEASIBLE"):
        return OptimizationResult(
            status=status,
            total_cost=None,
            foods=[],
            nutrition=None,
        )

    selected_foods: list[SelectedFoodResult] = []
    total_cost = 0.0
    total_calories = 0.0
    total_protein = 0.0
    total_fat = 0.0
    total_carbs = 0.0

    for food, var in zip(foods, variables):
        units = var.solution_value()
        if units <= ZERO_UNIT_THRESHOLD:
            continue

        quantity_grams = round(units * 100.0, 4)
        item_cost = round(units * food.cost_per_100g, 4)
        item_calories = round(units * food.calories_per_100g, 4)
        item_protein = round(units * food.protein_per_100g, 4)
        item_carbs = round(units * food.carbs_per_100g, 4)
        item_fat = round(units * food.fat_per_100g, 4)

        selected_foods.append(
            SelectedFoodResult(
                food_id=food.food_id,
                food_name_ar=food.food_name_ar,
                quantity_grams=quantity_grams,
                cost=item_cost,
                calories=item_calories,
                protein=item_protein,
                carbs=item_carbs,
                fat=item_fat,
            )
        )
        total_cost += item_cost
        total_calories += item_calories
        total_protein += item_protein
        total_fat += item_fat
        total_carbs += item_carbs

    return OptimizationResult(
        status=status,
        total_cost=round(total_cost, 4),
        foods=selected_foods,
        nutrition=NutritionTotals(
            calories=round(total_calories, 4),
            protein=round(total_protein, 4),
            fat=round(total_fat, 4),
            carbs=round(total_carbs, 4),
        ),
    )
