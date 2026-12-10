"""Tests for the food dataset loader and validator."""

from pathlib import Path
import pytest

from app.data_loader import (
    DEFAULT_DATASET_PATH,
    DatasetValidationError,
    REQUIRED_COLUMNS,
    load_foods_dataset,
)


def test_dataset_loads_successfully() -> None:
    foods = load_foods_dataset(DEFAULT_DATASET_PATH)
    assert len(foods) == 128
    assert foods[0].food_id == "EGY_001"
    assert foods[0].food_name_ar == "أرز مصري معبأ"


def test_dataset_contains_valid_required_columns(tmp_path: Path) -> None:
    bad_csv = tmp_path / "missing_col.csv"
    bad_csv.write_text(
        "Food_ID,Food_Name_AR,Cost_EGP_per_100g_Edible\nEGY_001,أرز,2.69\n",
        encoding="utf-8-sig",
    )
    with pytest.raises(DatasetValidationError, match="missing required columns"):
        load_foods_dataset(bad_csv)


def test_food_items_have_valid_costs_and_nutrition() -> None:
    foods = load_foods_dataset(DEFAULT_DATASET_PATH)
    seen_ids = set()
    for item in foods:
        assert item.food_id
        assert item.food_id not in seen_ids
        seen_ids.add(item.food_id)
        assert item.food_name_ar
        assert item.cost_per_100g > 0
        assert item.calories_per_100g >= 0
        assert item.protein_per_100g >= 0
        assert item.carbs_per_100g >= 0
        assert item.fat_per_100g >= 0


def test_dataset_rejects_negative_nutrition(tmp_path: Path) -> None:
    bad_csv = tmp_path / "negative.csv"
    header = ",".join(REQUIRED_COLUMNS)
    bad_csv.write_text(
        f"{header}\nEGY_999,طعام تجريبي,5.0,100,-1.0,10.0,1.0\n",
        encoding="utf-8-sig",
    )
    with pytest.raises(DatasetValidationError, match="negative nutritional values"):
        load_foods_dataset(bad_csv)


def test_dataset_missing_file_raises(tmp_path: Path) -> None:
    with pytest.raises(FileNotFoundError):
        load_foods_dataset(tmp_path / "does_not_exist.csv")
