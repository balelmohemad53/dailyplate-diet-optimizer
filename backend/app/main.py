"""FastAPI application for the Smart Diet Cost Optimizer."""

from __future__ import annotations

from contextlib import asynccontextmanager
import os
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.data_loader import DEFAULT_DATASET_PATH, FoodItem, load_foods_dataset
from app.optimizer import OptimizationConstraints, optimize_diet
from app.schemas import (
    FoodResponse,
    HealthResponse,
    NutritionSummary,
    OptimizedFoodItem,
    OptimizeRequest,
    OptimizeResponse,
)

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]


def _get_cors_origins() -> list[str]:
    env_origins = os.getenv("ALLOWED_ORIGINS", "")
    extra = [o.strip() for o in env_origins.split(",") if o.strip()]
    return list(dict.fromkeys([*DEFAULT_CORS_ORIGINS, *extra]))


def _get_dataset_path() -> Path:
    env_path = os.getenv("DATASET_PATH")
    return Path(env_path) if env_path else DEFAULT_DATASET_PATH


def _load_into_state(target_app: FastAPI) -> list[FoodItem]:
    foods = load_foods_dataset(_get_dataset_path())
    target_app.state.foods = foods
    target_app.state.foods_by_id = {food.food_id: food for food in foods}
    return foods


def _get_foods(target_app: FastAPI) -> tuple[list[FoodItem], dict[str, FoodItem]]:
    foods: list[FoodItem] | None = getattr(target_app.state, "foods", None)
    foods_by_id: dict[str, FoodItem] | None = getattr(
        target_app.state, "foods_by_id", None
    )
    if foods is None or foods_by_id is None:
        foods = _load_into_state(target_app)
        foods_by_id = target_app.state.foods_by_id
    return foods, foods_by_id


@asynccontextmanager
async def lifespan(target_app: FastAPI):
    _load_into_state(target_app)
    yield


app = FastAPI(
    title="Smart Diet Cost Optimizer API",
    description="Operations Research linear programming diet cost optimizer using OR-Tools GLOP.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    foods, _ = _get_foods(app)
    return HealthResponse(status="ok", foods_loaded=len(foods))


@app.get("/foods", response_model=list[FoodResponse])
def list_foods() -> list[FoodResponse]:
    foods, _ = _get_foods(app)
    return [
        FoodResponse(
            food_id=food.food_id,
            food_name_ar=food.food_name_ar,
            cost_egp_per_100g=food.cost_per_100g,
            calories_kcal_per_100g=food.calories_per_100g,
            protein_g_per_100g=food.protein_per_100g,
            carbs_g_per_100g=food.carbs_per_100g,
            fat_g_per_100g=food.fat_per_100g,
        )
        for food in foods
    ]


@app.post("/optimize", response_model=OptimizeResponse)
def optimize(request: OptimizeRequest) -> OptimizeResponse:
    foods, foods_by_id = _get_foods(app)

    if request.food_ids is not None:
        unique_ids = list(dict.fromkeys(request.food_ids))
        unknown_ids = [fid for fid in unique_ids if fid not in foods_by_id]
        if unknown_ids:
            raise HTTPException(
                status_code=422,
                detail=f"Unknown food_ids: {', '.join(unknown_ids)}",
            )
        selected_foods = [foods_by_id[fid] for fid in unique_ids]
    else:
        selected_foods = foods

    result = optimize_diet(
        selected_foods,
        OptimizationConstraints(
            min_calories=request.min_calories,
            max_calories=request.max_calories,
            min_protein=request.min_protein,
            max_fat=request.max_fat,
            max_carbs=request.max_carbs,
            max_budget=request.max_budget,
            max_quantity_grams=request.max_quantity_grams,
            min_quantity_grams=request.min_quantity_grams,
        ),
    )

    if result.status not in ("OPTIMAL", "FEASIBLE") or result.nutrition is None:
        message = (
            "No feasible diet plan satisfies all constraints simultaneously. "
            "Try increasing your budget, relaxing fat/carbs limits, raising max calories, "
            "selecting more foods, or increasing max_quantity_grams."
            if result.status == "INFEASIBLE"
            else f"Optimization ended with solver status: {result.status}."
        )
        return OptimizeResponse(
            status=result.status,  # type: ignore[arg-type]
            total_cost=None,
            foods=[],
            nutrition=None,
            message=message,
        )

    return OptimizeResponse(
        status=result.status,  # type: ignore[arg-type]
        total_cost=result.total_cost,
        foods=[
            OptimizedFoodItem(
                food_id=item.food_id,
                food_name_ar=item.food_name_ar,
                quantity_grams=item.quantity_grams,
                cost=item.cost,
                calories=item.calories,
                protein=item.protein,
                carbs=item.carbs,
                fat=item.fat,
            )
            for item in result.foods
        ],
        nutrition=NutritionSummary(
            calories=result.nutrition.calories,
            protein=result.nutrition.protein,
            fat=result.nutrition.fat,
            carbs=result.nutrition.carbs,
        ),
    )
