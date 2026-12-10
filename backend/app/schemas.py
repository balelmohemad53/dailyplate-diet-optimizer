"""Pydantic schemas for the Smart Diet Cost Optimizer API."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator

SolverStatus = Literal[
    "OPTIMAL",
    "FEASIBLE",
    "INFEASIBLE",
    "UNBOUNDED",
    "ABNORMAL",
    "NOT_SOLVED",
]


class HealthResponse(BaseModel):
    status: Literal["ok"]
    foods_loaded: int


class FoodResponse(BaseModel):
    food_id: str
    food_name_ar: str
    cost_egp_per_100g: float
    calories_kcal_per_100g: float
    protein_g_per_100g: float
    carbs_g_per_100g: float
    fat_g_per_100g: float


class OptimizeRequest(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    min_calories: float = Field(..., ge=0, description="Minimum daily calories (kcal)")
    max_calories: float = Field(..., gt=0, description="Maximum daily calories (kcal)")
    min_protein: float = Field(..., ge=0, description="Minimum daily protein (g)")
    max_fat: float = Field(..., ge=0, description="Maximum daily fat (g)")
    max_carbs: float = Field(..., ge=0, description="Maximum daily carbohydrates (g)")
    max_budget: float = Field(..., gt=0, description="Maximum daily budget (EGP)")
    max_quantity_grams: float | None = Field(
        default=None,
        gt=0,
        description="Optional maximum quantity per food item in grams",
    )
    min_quantity_grams: float | None = Field(
        default=None,
        ge=0,
        description="Optional minimum quantity per food item in grams",
    )
    food_ids: list[str] | None = Field(
        default=None,
        min_length=1,
        description="Optional subset of Food_IDs to include in optimization",
    )

    @model_validator(mode="after")
    def validate_ranges(self) -> OptimizeRequest:
        if self.min_calories > self.max_calories:
            raise ValueError("min_calories cannot be greater than max_calories.")
        if (
            self.min_quantity_grams is not None
            and self.max_quantity_grams is not None
            and self.min_quantity_grams > self.max_quantity_grams
        ):
            raise ValueError(
                "min_quantity_grams cannot be greater than max_quantity_grams."
            )
        return self


class OptimizedFoodItem(BaseModel):
    food_id: str
    food_name_ar: str
    quantity_grams: float
    cost: float
    calories: float
    protein: float
    carbs: float
    fat: float


class NutritionSummary(BaseModel):
    calories: float
    protein: float
    fat: float
    carbs: float


class OptimizeResponse(BaseModel):
    status: SolverStatus
    total_cost: float | None = None
    foods: list[OptimizedFoodItem] = Field(default_factory=list)
    nutrition: NutritionSummary | None = None
    message: str | None = None
