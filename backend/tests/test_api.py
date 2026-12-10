"""API integration tests for the Smart Diet Cost Optimizer FastAPI backend."""

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["foods_loaded"] == 128


def test_foods_endpoint(client: TestClient) -> None:
    response = client.get("/foods")
    assert response.status_code == 200
    foods = response.json()
    assert len(foods) == 128
    first = foods[0]
    assert first["food_id"] == "EGY_001"
    assert first["food_name_ar"] == "أرز مصري معبأ"
    assert first["cost_egp_per_100g"] > 0
    assert first["calories_kcal_per_100g"] >= 0
    assert first["protein_g_per_100g"] >= 0
    assert first["carbs_g_per_100g"] >= 0
    assert first["fat_g_per_100g"] >= 0


def test_optimize_feasible_case(client: TestClient) -> None:
    request_payload = {
        "min_calories": 1500,
        "max_calories": 2000,
        "min_protein": 60,
        "max_fat": 70,
        "max_carbs": 250,
        "max_budget": 150,
        "max_quantity_grams": None,
    }
    response = client.post("/optimize", json=request_payload)
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "OPTIMAL"
    assert data["total_cost"] is not None
    assert data["total_cost"] <= request_payload["max_budget"] + 1e-3
    assert len(data["foods"]) > 0

    nutrition = data["nutrition"]
    assert nutrition["calories"] >= request_payload["min_calories"] - 1e-3
    assert nutrition["calories"] <= request_payload["max_calories"] + 1e-3
    assert nutrition["protein"] >= request_payload["min_protein"] - 1e-3
    assert nutrition["fat"] <= request_payload["max_fat"] + 1e-3
    assert nutrition["carbs"] <= request_payload["max_carbs"] + 1e-3

    foods_catalog = {f["food_id"]: f for f in client.get("/foods").json()}
    computed_cost = 0.0
    for item in data["foods"]:
        assert item["quantity_grams"] > 0
        assert item["cost"] > 0
        computed_cost += (item["quantity_grams"] / 100.0) * foods_catalog[item["food_id"]]["cost_egp_per_100g"]

    assert data["total_cost"] == pytest.approx(sum(f["cost"] for f in data["foods"]), abs=1e-3)
    assert data["total_cost"] == pytest.approx(computed_cost, abs=1e-2)


def test_optimize_respects_optional_max_quantity(client: TestClient) -> None:
    request_payload = {
        "min_calories": 1500,
        "max_calories": 2000,
        "min_protein": 60,
        "max_fat": 70,
        "max_carbs": 250,
        "max_budget": 150,
        "max_quantity_grams": 200,
    }
    response = client.post("/optimize", json=request_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "OPTIMAL"
    for item in data["foods"]:
        assert 0 < item["quantity_grams"] <= 200.0 + 1e-3


def test_optimize_with_selected_food_ids(client: TestClient) -> None:
    selected_ids = ["EGY_001", "EGY_020", "EGY_033", "EGY_068", "EGY_139"]
    request_payload = {
        "min_calories": 1500,
        "max_calories": 2000,
        "min_protein": 60,
        "max_fat": 70,
        "max_carbs": 250,
        "max_budget": 150,
        "max_quantity_grams": None,
        "food_ids": selected_ids,
    }
    response = client.post("/optimize", json=request_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "OPTIMAL"
    returned_ids = {item["food_id"] for item in data["foods"]}
    assert returned_ids.issubset(set(selected_ids))


def test_optimize_with_selected_food_ids_and_min_quantity(client: TestClient) -> None:
    selected_ids = ["EGY_001", "EGY_033", "EGY_085", "EGY_110"]
    request_payload = {
        "min_calories": 1500,
        "max_calories": 2000,
        "min_protein": 60,
        "max_fat": 70,
        "max_carbs": 250,
        "max_budget": 150,
        "max_quantity_grams": None,
        "min_quantity_grams": 50,
        "food_ids": selected_ids,
    }
    response = client.post("/optimize", json=request_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "OPTIMAL"
    returned_ids = {item["food_id"] for item in data["foods"]}
    assert returned_ids == set(selected_ids)
    for item in data["foods"]:
        assert item["quantity_grams"] >= 50.0 - 1e-3


def test_optimize_infeasible_returns_infeasible_status(client: TestClient) -> None:
    request_payload = {
        "min_calories": 2200,
        "max_calories": 2500,
        "min_protein": 120,
        "max_fat": 30,
        "max_carbs": 150,
        "max_budget": 2.0,
        "max_quantity_grams": None,
    }
    response = client.post("/optimize", json=request_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "INFEASIBLE"
    assert data["foods"] == []
    assert data["total_cost"] is None
    assert data["nutrition"] is None
    assert data["message"]


@pytest.mark.parametrize(
    "invalid_payload",
    [
        # Negative value
        {
            "min_calories": -100,
            "max_calories": 2000,
            "min_protein": 60,
            "max_fat": 70,
            "max_carbs": 250,
            "max_budget": 150,
        },
        # min_calories > max_calories
        {
            "min_calories": 2500,
            "max_calories": 2000,
            "min_protein": 60,
            "max_fat": 70,
            "max_carbs": 250,
            "max_budget": 150,
        },
        # Missing required field (max_budget)
        {
            "min_calories": 1500,
            "max_calories": 2000,
            "min_protein": 60,
            "max_fat": 70,
            "max_carbs": 250,
        },
        # Invalid zero budget
        {
            "min_calories": 1500,
            "max_calories": 2000,
            "min_protein": 60,
            "max_fat": 70,
            "max_carbs": 250,
            "max_budget": 0,
        },
        # Invalid max_quantity_grams <= 0
        {
            "min_calories": 1500,
            "max_calories": 2000,
            "min_protein": 60,
            "max_fat": 70,
            "max_carbs": 250,
            "max_budget": 150,
            "max_quantity_grams": 0,
        },
        # Unknown food_id
        {
            "min_calories": 1500,
            "max_calories": 2000,
            "min_protein": 60,
            "max_fat": 70,
            "max_carbs": 250,
            "max_budget": 150,
            "food_ids": ["DOES_NOT_EXIST"],
        },
        # min_quantity_grams > max_quantity_grams
        {
            "min_calories": 1500,
            "max_calories": 2000,
            "min_protein": 60,
            "max_fat": 70,
            "max_carbs": 250,
            "max_budget": 150,
            "min_quantity_grams": 200,
            "max_quantity_grams": 100,
        },
    ],
)
def test_optimize_rejects_invalid_inputs(client: TestClient, invalid_payload: dict) -> None:
    response = client.post("/optimize", json=invalid_payload)
    assert response.status_code == 422
