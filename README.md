# DailyPlate — Smart Diet Cost Optimizer

An academic **Operations Research** project that finds the lowest-cost daily combination of Egyptian foods satisfying user-specified nutritional and budget constraints using Linear Programming (**Google OR-Tools GLOP**), a **FastAPI** backend, and a bilingual Arabic (RTL) / English (LTR) **React + TypeScript + Vite** frontend.

---

## 1. Project Architecture

```text
dailyplate/
├── data/
│   └── egypt_foods_solver.csv        # 128 Egyptian foods (values per 100g edible portion)
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── data_loader.py            # UTF-8 BOM CSV loader & dataset validator
│   │   ├── optimizer.py              # OR-Tools GLOP Linear Programming model
│   │   ├── schemas.py                # Pydantic request/response validation schemas
│   │   └── main.py                   # FastAPI server, startup dataset cache, CORS, endpoints
│   ├── tests/
│   │   ├── test_data_loader.py       # Dataset loading & integrity tests
│   │   ├── test_optimizer.py         # Solver feasibility, optimality & constraint tests
│   │   └── test_api.py               # FastAPI endpoint & validation tests
│   ├── pytest.ini
│   └── requirements.txt
├── src/                              # React + TypeScript + Vite + Tailwind CSS frontend
│   ├── components/                   # TargetForm, FoodSelector, GenerateBar, DietResults, etc.
│   ├── i18n/                         # Arabic (RTL) & English (LTR) dictionaries
│   ├── lib/                          # Input validation & constraint evaluation helpers
│   ├── services/                     # apiDietService.ts -> FastAPI integration
│   └── types/                        # Shared TypeScript interfaces
├── .env.example                      # VITE_API_URL=http://localhost:8000
├── package.json
└── README.md
```

---

## 2. Mathematical Optimization Model (OR-Tools GLOP)

- **Decision Variables**: For each food item $i \in \{1, \dots, n\}$, $x_i \ge 0$ represents the number of **100g edible units** of food $i$ (so grams $= 100 \cdot x_i$).
- **Objective Function**: Minimize total daily cost in EGP:
  $$\min \sum_{i} \text{Cost}_i \cdot x_i$$
- **Constraints (dynamic per request)**:
  1. $\sum_i \text{Calories}_i \cdot x_i \ge \text{min\_calories}$
  2. $\sum_i \text{Calories}_i \cdot x_i \le \text{max\_calories}$
  3. $\sum_i \text{Protein}_i \cdot x_i \ge \text{min\_protein}$
  4. $\sum_i \text{Fat}_i \cdot x_i \le \text{max\_fat}$
  5. $\sum_i \text{Carbs}_i \cdot x_i \le \text{max\_carbs}$
  6. $\sum_i \text{Cost}_i \cdot x_i \le \text{max\_budget}$
  7. $x_i \ge 0$ (and optionally $x_i \le \text{max\_quantity\_grams} / 100$ only when `max_quantity_grams` is provided)

The dataset is loaded once into memory when FastAPI starts (`utf-8-sig`), and values in `egypt_foods_solver.csv` are already per 100g edible portion.

---

## 3. Backend Setup & Running FastAPI

### Prerequisites
- Python 3.11+ (tested on Python 3.13.7)
- Node.js 18+ and npm

### Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### Run the FastAPI Server

From the `backend/` directory:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

---

## 4. Frontend Setup & Running Vite

From the project root (`dailyplate/`):

1. Configure the backend URL (defaults to `http://localhost:8000`):
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```

The UI runs at `http://localhost:5173`.

To create a production build:
```bash
npm run build
```

---

## 5. Running Automated Tests

From the `backend/` directory:

```bash
pytest -v
```

This executes:
- `tests/test_data_loader.py` — CSV structure, UTF-8 BOM encoding, column checks, and non-negative nutrition validation.
- `tests/test_optimizer.py` — Optimal solutions, constraint satisfaction, optional `max_quantity_grams`, no arbitrary default cap, and infeasible detection.
- `tests/test_api.py` — `/health`, `/foods`, `/optimize` feasible/infeasible/subset requests, cost verification, and Pydantic `422` validation errors.

---

## 6. API Endpoints

### `GET /health`
Returns server status and count of loaded foods:
```json
{ "status": "ok", "foods_loaded": 128 }
```

### `GET /foods`
Returns all 128 food items from `data/egypt_foods_solver.csv` with `food_id`, `food_name_ar`, `cost_egp_per_100g`, `calories_kcal_per_100g`, `protein_g_per_100g`, `carbs_g_per_100g`, and `fat_g_per_100g`.

### `POST /optimize`

**Example Request:**
```json
{
  "min_calories": 1500,
  "max_calories": 2000,
  "min_protein": 60,
  "max_fat": 70,
  "max_carbs": 250,
  "max_budget": 150,
  "max_quantity_grams": null
}
```
*(Optional `food_ids: string[] | null` restricts optimization to selected food IDs; omitting it optimizes over all 128 foods.)*

**Example Optimal Response:**
```json
{
  "status": "OPTIMAL",
  "total_cost": 14.25,
  "foods": [
    {
      "food_id": "EGY_001",
      "food_name_ar": "أرز مصري معبأ",
      "quantity_grams": 200.0,
      "cost": 5.38,
      "calories": 742.0,
      "protein": 14.2,
      "carbs": 162.4,
      "fat": 1.4
    }
  ],
  "nutrition": {
    "calories": 1500.0,
    "protein": 60.0,
    "fat": 29.16,
    "carbs": 250.0
  },
  "message": null
}
```

When constraints cannot be satisfied simultaneously, `status` is `"INFEASIBLE"` (or `"UNBOUNDED"` / `"ABNORMAL"` / `"NOT_SOLVED"`), `foods` is `[]`, and `total_cost` and `nutrition` are `null`.
