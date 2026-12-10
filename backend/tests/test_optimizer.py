"""Unit tests for the OR-Tools GLOP diet optimizer."""

import pytest

from app.data_loader import DEFAULT_DATASET_PATH, load_foods_dataset
from app.optimizer import OptimizationConstraints, optimize_diet


@pytest.fixture(scope="module")
def foods():
    return load_foods_dataset(DEFAULT_DATASET_PATH)


def test_feasible_optimal_solution(foods) -> None:
    constraints = OptimizationConstraints(
        min_calories=1500,
        max_calories=2000,
        min_protein=60,
        max_fat=70,
        max_carbs=250,
        max_budget=150,
        max_quantity_grams=None,
    )
    result = optimize_diet(foods, constraints)

    assert result.status == "OPTIMAL"
    assert result.total_cost is not None
    assert result.nutrition is not None
    assert len(result.foods) > 0

    # Constraint checks (allowing tiny LP numerical tolerance)
    assert result.nutrition.calories >= constraints.min_calories - 1e-3
    assert result.nutrition.calories <= constraints.max_calories + 1e-3
    assert result.nutrition.protein >= constraints.min_protein - 1e-3
    assert result.nutrition.fat <= constraints.max_fat + 1e-3
    assert result.nutrition.carbs <= constraints.max_carbs + 1e-3
    assert result.total_cost <= constraints.max_budget + 1e-3

    # Positive quantities and consistent cost
    food_map = {f.food_id: f for f in foods}
    recomputed_cost = 0.0
    for item in result.foods:
        assert item.quantity_grams > 0
        assert item.cost > 0
        recomputed_cost += (item.quantity_grams / 100.0) * food_map[item.food_id].cost_per_100g

    assert result.total_cost == pytest.approx(sum(i.cost for i in result.foods), abs=1e-3)
    assert result.total_cost == pytest.approx(recomputed_cost, abs=1e-2)


def test_infeasible_constraints_return_infeasible(foods) -> None:
    constraints = OptimizationConstraints(
        min_calories=2500,
        max_calories=2600,
        min_protein=120,
        max_fat=40,
        max_carbs=200,
        max_budget=1.0,  # Impossibly low budget
        max_quantity_grams=None,
    )
    result = optimize_diet(foods, constraints)

    assert result.status == "INFEASIBLE"
    assert result.foods == []
    assert result.total_cost is None
    assert result.nutrition is None


def test_optional_max_quantity_grams_respected(foods) -> None:
    constraints = OptimizationConstraints(
        min_calories=1500,
        max_calories=2000,
        min_protein=60,
        max_fat=70,
        max_carbs=250,
        max_budget=150,
        max_quantity_grams=150,
    )
    result = optimize_diet(foods, constraints)

    assert result.status == "OPTIMAL"
    assert len(result.foods) > 0
    for item in result.foods:
        assert 0 < item.quantity_grams <= 150.0 + 1e-3


def test_no_arbitrary_quantity_limit_by_default(foods) -> None:
    # With no max_quantity_grams, the solver is free to pick > 300g of a single cheap food
    constraints = OptimizationConstraints(
        min_calories=1800,
        max_calories=2000,
        min_protein=40,
        max_fat=70,
        max_carbs=450,
        max_budget=150,
        max_quantity_grams=None,
    )
    result = optimize_diet(foods, constraints)

    assert result.status == "OPTIMAL"
    assert any(item.quantity_grams > 300.0 for item in result.foods)


def test_min_quantity_grams_includes_all_selected_foods(foods) -> None:
    subset = [f for f in foods if f.food_id in {"EGY_001", "EGY_033", "EGY_085", "EGY_110"}]
    constraints = OptimizationConstraints(
        min_calories=1500,
        max_calories=2000,
        min_protein=60,
        max_fat=70,
        max_carbs=250,
        max_budget=150,
        max_quantity_grams=None,
        min_quantity_grams=50.0,
    )
    result = optimize_diet(subset, constraints)

    assert result.status == "OPTIMAL"
    assert {item.food_id for item in result.foods} == {"EGY_001", "EGY_033", "EGY_085", "EGY_110"}
    for item in result.foods:
        assert item.quantity_grams >= 50.0 - 1e-3
