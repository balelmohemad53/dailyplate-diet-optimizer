"""Dataset loader and validator for egypt_foods_solver.csv."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import math
import pandas as pd

REQUIRED_COLUMNS: tuple[str, ...] = (
    "Food_ID",
    "Food_Name_AR",
    "Cost_EGP_per_100g_Edible",
    "Calories_kcal_per_100g_Edible",
    "Protein_g_per_100g_Edible",
    "Carbs_g_per_100g_Edible",
    "Fat_g_per_100g_Edible",
)

NUMERIC_COLUMNS: tuple[str, ...] = (
    "Cost_EGP_per_100g_Edible",
    "Calories_kcal_per_100g_Edible",
    "Protein_g_per_100g_Edible",
    "Carbs_g_per_100g_Edible",
    "Fat_g_per_100g_Edible",
)

DEFAULT_DATASET_PATH = (
    Path(__file__).resolve().parents[2] / "data" / "egypt_foods_solver.csv"
)


@dataclass(frozen=True, slots=True)
class FoodItem:
    """Represents one usable food item with values per 100g edible portion."""

    food_id: str
    food_name_ar: str
    cost_per_100g: float
    calories_per_100g: float
    protein_per_100g: float
    carbs_per_100g: float
    fat_per_100g: float


class DatasetValidationError(ValueError):
    """Raised when the food CSV fails structural or value validation."""


def load_foods_dataset(csv_path: Path | str = DEFAULT_DATASET_PATH) -> list[FoodItem]:
    """Load and validate the food dataset from CSV using UTF-8 BOM encoding."""
    path = Path(csv_path)
    if not path.is_file():
        raise FileNotFoundError(f"Food dataset file not found: {path}")

    df = pd.read_csv(path, encoding="utf-8-sig")

    missing = [col for col in REQUIRED_COLUMNS if col not in df.columns]
    if missing:
        raise DatasetValidationError(
            f"Dataset is missing required columns: {', '.join(missing)}"
        )

    if df.empty:
        raise DatasetValidationError("Dataset contains no food rows.")

    if df[list(REQUIRED_COLUMNS)].isnull().any().any():
        null_cols = [col for col in REQUIRED_COLUMNS if df[col].isnull().any()]
        raise DatasetValidationError(
            f"Dataset contains null values in columns: {', '.join(null_cols)}"
        )

    df = df.copy()
    df["Food_ID"] = df["Food_ID"].astype(str).str.strip()
    df["Food_Name_AR"] = df["Food_Name_AR"].astype(str).str.strip()

    if (df["Food_ID"] == "").any():
        raise DatasetValidationError("Dataset contains empty Food_ID values.")
    if (df["Food_Name_AR"] == "").any():
        raise DatasetValidationError("Dataset contains empty Food_Name_AR values.")
    if df["Food_ID"].duplicated().any():
        dups = df.loc[df["Food_ID"].duplicated(), "Food_ID"].tolist()
        raise DatasetValidationError(f"Duplicate Food_ID values found: {dups}")

    for col in NUMERIC_COLUMNS:
        df[col] = pd.to_numeric(df[col], errors="raise")
        if not df[col].map(math.isfinite).all():
            raise DatasetValidationError(
                f"Dataset column '{col}' contains non-finite values."
            )

    if (df["Cost_EGP_per_100g_Edible"] <= 0).any():
        raise DatasetValidationError(
            "Dataset contains food items with non-positive cost."
        )

    for col in (
        "Calories_kcal_per_100g_Edible",
        "Protein_g_per_100g_Edible",
        "Carbs_g_per_100g_Edible",
        "Fat_g_per_100g_Edible",
    ):
        if (df[col] < 0).any():
            raise DatasetValidationError(
                f"Dataset column '{col}' contains negative nutritional values."
            )

    return [
        FoodItem(
            food_id=row.Food_ID,
            food_name_ar=row.Food_Name_AR,
            cost_per_100g=float(row.Cost_EGP_per_100g_Edible),
            calories_per_100g=float(row.Calories_kcal_per_100g_Edible),
            protein_per_100g=float(row.Protein_g_per_100g_Edible),
            carbs_per_100g=float(row.Carbs_g_per_100g_Edible),
            fat_per_100g=float(row.Fat_g_per_100g_Edible),
        )
        for row in df.itertuples(index=False)
    ]
