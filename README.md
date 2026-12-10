# DailyPlate - Smart Diet Cost Optimizer

**Horus University, Faculty of Artificial Intelligence & Information**
**Operations Research, First Semester 2026-2027**

| Field | Value |
| --- | --- |
| Student | Belal Mohemad Mohemad |
| Student ID | 8241622 |
 

An academic Operations Research project that finds the lowest-cost daily combination of Egyptian foods satisfying user-specified nutritional and budget constraints using Linear Programming (Google OR-Tools GLOP), a FastAPI backend, and a bilingual Arabic (RTL) / English (LTR) React + TypeScript + Vite frontend.

## 1. Problem Statement and Motivation

The diet problem asks for the cheapest combination of foods that still meets a person's nutritional requirements: enough energy, enough protein, not too much fat or carbohydrate, at the lowest total cost. George Stigler posed it in 1945 in "The Cost of Subsistence" and answered it by hand, and the same problem later became one of the first practical applications of linear programming. It is worth solving again with local data because the answer is not an abstract number but a shopping list with a price on it. DailyPlate applies the model to 128 Egyptian foods with Egyptian prices, so a plan it returns can be bought in a local market instead of resting on the US food composition tables and prices that most diet-optimisation examples use. The model is kept deliberately simple, a continuous linear program with no integer or variety constraints, so that the shape of the answer stays visible: which cheap foods carry the protein, which carry the calories, and at what budget the money starts to bind. The sections below describe that model, the data behind it, the API, and one worked run.

## 2. Project Architecture

```
dailyplate/
  data/egypt_foods_solver.csv        # 128 Egyptian foods (values per 100g edible portion)
  backend/app/data_loader.py         # UTF-8 BOM CSV loader and dataset validator
  backend/app/optimizer.py           # OR-Tools GLOP Linear Programming model
  backend/app/schemas.py             # Pydantic request/response validation schemas
  backend/app/main.py                # FastAPI server, startup dataset cache, CORS, endpoints
  backend/tests/test_data_loader.py  # Dataset loading and integrity tests
  backend/tests/test_optimizer.py    # Solver feasibility, optimality and constraint tests
  backend/tests/test_api.py          # FastAPI endpoint and validation tests
  backend/pytest.ini
  backend/requirements.txt
  src/components/                    # TargetForm, FoodSelector, GenerateBar, DietResults, etc.
  src/i18n/                          # Arabic (RTL) and English (LTR) dictionaries
  src/lib/                           # Input validation and constraint evaluation helpers
  src/services/apiDietService.ts     # FastAPI integration
  src/types/                         # Shared TypeScript interfaces
  .env.example                       # VITE_API_URL=http://localhost:8000
  package.json
  README.md
```

The screenshots in Section 9 are saved under `docs/screenshots/`.

## 3. Mathematical Optimization Model (OR-Tools GLOP)

Let `F` be the set of foods used in a request, either all 128 or the subset named in `food_ids`. For each food `i` let `c_i` be its cost in EGP per 100 g, `cal_i` its energy in kcal per 100 g, and `p_i`, `f_i`, `cb_i` its protein, fat and carbohydrate in g per 100 g.

- **Decision variables:** `x_i >= 0`, the number of 100 g edible units of food `i`. The weight of food `i` in the plan is `100 * x_i` grams.
- **Objective:** minimise total daily cost, `sum(c_i * x_i)` in EGP.
- **Constraints, one set per request:**
  - `sum(cal_i * x_i) >= min_calories`
  - `sum(cal_i * x_i) <= max_calories`
  - `sum(p_i * x_i) >= min_protein`
  - `sum(f_i * x_i) <= max_fat`
  - `sum(cb_i * x_i) <= max_carbs`
  - `sum(c_i * x_i) <= max_budget`
  - `x_i >= 0`, plus `x_i <= max_quantity_grams / 100` only when `max_quantity_grams` is provided. There is no default upper cap on a food.
  - `x_i = 0` for any food outside `food_ids`, when that field is given.
- The dataset is loaded once at FastAPI startup with `utf-8-sig`, and the values in `egypt_foods_solver.csv` are already per 100 g edible portion, so the model does no unit conversion of its own.
- GLOP is a linear solver, not an integer one, so it returns the exact optimum of the continuous problem: quantities come back fractional (0.5 units is 50 g) and the cost it reports is a lower bound on any version of the same request that is restricted to whole portions.

 
## 4. Data

`data/egypt_foods_solver.csv` holds 128 foods, one row per food, encoded UTF-8 with BOM and read with `utf-8-sig`. Its columns are `food_id`, `food_name_ar`, `cost_egp_per_100g`, `calories_kcal_per_100g`, `protein_g_per_100g`, `carbs_g_per_100g` and `fat_g_per_100g`. The workbook it is derived from, `DailyPlate_Solver_Ready.csv` in the repo root, keeps the audit columns behind those values: `Category`, `Food_State`, `Edible_Portion`, `Price_Date`, `Price_Location`, `Price_Source_URL`, `Nutrition_Source_URL`, `Fiber_g_per_100g_Edible`, `Notes` and `QA_Flags`.

**Prices.** 124 of the 129 price observations are dated 2026-12-07; four are dated 2026-10-15 and one 2026-10-01, and the file flags those rows as older than the rest.

| Price source | Foods |
| --- | --- |
| IDSC price observatory, national average (app.prices.idsc.gov.eg) | 76 |
| Carrefour Egypt online, Greater Cairo retail | 48 |
| WFP / CAPMAS national average (data.humdata.org) | 4 |
| FAO FPMA, urban CAPMAS average | 1 |

**Nutrition.** 111 foods take their values from the FAO food composition tables for the Near East and 18 from USDA FoodData Central, and every row keeps its source URL.

**Units and basis.** All values are per 100 g of edible portion, so inedible parts are excluded and the weight in a plan is the weight actually eaten. Each row records its own `Food_State` (raw, raw_dry, cheese, baked, liquid oil and others), so the raw-versus-cooked basis is recorded per food rather than assumed; the staples are recorded raw or raw_dry.

**Known limits, from the file's own `QA_Flags`.** Black sugarcane molasses (EGY_148) has no fat value and is excluded from the solver input, which is why the model runs on 128 foods. Ten rows have no fiber value. Five use a nutrition reference for a similar rather than an exact retail product and are marked as documented proxies. Five use a liquid density assumption to put a price on a per-100 g basis. Four carry a price older than the rest of the file. A macro check (4 x protein + 4 x carbohydrate + 9 x fat against the recorded calories) stays within 10 percent for 96 of the 128 foods; 30 of the 32 that fall outside are fruit and vegetables, where the recorded energy includes fiber and the three-macro sum does not, so the gap is expected rather than an error.

## 5. Backend Setup

Prerequisites: Python 3.11+ (tested on 3.13.7), Node.js 18+ and npm.

```
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Swagger UI is at http://localhost:8000/docs and the OpenAPI JSON at http://localhost:8000/openapi.json.

## 6. Frontend Setup

From the project root:

```
cp .env.example .env
npm install
npm run dev
```

The UI is at http://localhost:5173. Production build: `npm run build`.

### Food selector

The selector opens on a subset of the 128 foods rather than the whole file (16 foods in the current build), and a control switches between that short list and the full set. The search box matches either an Arabic food name or a `food_id` such as `EGY_001`, and the counter above the list shows how many of the 128 foods are currently selected. A food that is not selected in the UI is simply absent from `food_ids` in the request, so the solver cannot use it.

## 7. Running Automated Tests

From `backend/`: `pytest -v`.

The suite covers CSV structure, the UTF-8 BOM encoding and non-negative nutrition validation (`test_data_loader.py`); optimal solutions, constraint satisfaction, the optional `max_quantity_grams` bound, the absence of any arbitrary default cap, and infeasible detection (`test_optimizer.py`); and `/health`, `/foods`, `/optimize` for feasible, infeasible and subset requests, cost verification and Pydantic 422 validation errors (`test_api.py`).

## 8. API Endpoints

**GET /health** returns the status and the number of loaded foods:

```json
{"status": "ok", "foods_loaded": 128}
```

**GET /foods** returns all 128 foods with `food_id`, `food_name_ar`, `cost_egp_per_100g`, `calories_kcal_per_100g`, `protein_g_per_100g`, `carbs_g_per_100g` and `fat_g_per_100g`.

**POST /optimize** takes `min_calories`, `max_calories`, `min_protein`, `max_fat`, `max_carbs`, `max_budget`, and optionally `max_quantity_grams` and `food_ids`. The request below is the one behind the run in Section 10 and the screenshots in Section 9; it returns 13 foods totalling 650 g:

```json
{"min_calories": 1500, "max_calories": 2000, "min_protein": 60, "max_fat": 70, "max_carbs": 250, "max_budget": 300, "max_quantity_grams": null}
```

```json
{
  "status": "OPTIMAL",
  "foods": [
    {"food_name_ar": "زبادي طبيعي كامل الدسم", "quantity_grams": 50, "cost_egp": 4.17, "calories_kcal": 29.5, "protein_g": 1.9},
    {"food_name_ar": "جبنة قريش", "quantity_grams": 50, "cost_egp": 5.07, "calories_kcal": 38.5, "protein_g": 4.9},
    {"food_name_ar": "أرز بسمتي", "quantity_grams": 50, "cost_egp": 6.94, "calories_kcal": 181.5, "protein_g": 3.8},
    {"food_name_ar": "أرز مصري معبأ", "quantity_grams": 50, "cost_egp": 1.35, "calories_kcal": 185.5, "protein_g": 3.6},
    {"food_name_ar": "أرز مصري سائب", "quantity_grams": 50, "cost_egp": 1.38, "calories_kcal": 185.5, "protein_g": 3.6},
    {"food_name_ar": "مكرونة معبأة", "quantity_grams": 50, "cost_egp": 1.53, "calories_kcal": 189.5, "protein_g": 5.5},
    {"food_name_ar": "رقائق الشوفان", "quantity_grams": 50, "cost_egp": 6.35, "calories_kcal": 184.5, "protein_g": 5.9},
    {"food_name_ar": "توست أبيض", "quantity_grams": 50, "cost_egp": 5.90, "calories_kcal": 146.5, "protein_g": 4.4},
    {"food_name_ar": "لحم بقري كندوز", "quantity_grams": 50, "cost_egp": 22.56, "calories_kcal": 134.0, "protein_g": 8.5},
    {"food_name_ar": "لحم بقري مفروم بلدي", "quantity_grams": 50, "cost_egp": 21.50, "calories_kcal": 107.5, "protein_g": 9.3},
    {"food_name_ar": "لحم كندوز صغير", "quantity_grams": 50, "cost_egp": 21.57, "calories_kcal": 134.0, "protein_g": 8.5},
    {"food_name_ar": "كبدة بقري شرائح مجمدة", "quantity_grams": 50, "cost_egp": 20.20, "calories_kcal": 67.0, "protein_g": 9.5},
    {"food_name_ar": "لحم ضأن صافي", "quantity_grams": 50, "cost_egp": 23.93, "calories_kcal": 158.5, "protein_g": 8.1}
  ],
  "total_cost": 142.43,
  "nutrition": {"calories_kcal": 1742.0, "protein_g": 77.2, "fat_g": 51.7, "carbs_g": 232.7}
}
```

The item values are rounded to one decimal place for display, so they do not sum exactly to the totals; `total_cost` and the `nutrition` block are the authoritative figures. `food_id` is left out of the items above for brevity and is returned for every food by the API.

When the constraints cannot be satisfied, `status` is `INFEASIBLE` (or `UNBOUNDED`, `ABNORMAL`, `NOT_SOLVED`), `foods` is empty, and `total_cost` and `nutrition` are `null`.

## 9. Screenshots

The three images below are crops of the running application in Arabic (RTL) mode, from the run reported in Section 10: 1,500-2,000 kcal, protein at least 60 g, fat at most 70 g, carbs at most 250 g, budget 300 EGP.

![Landing page](docs/screenshots/landing.jpeg)

*The landing page: the hero line and its single call to action, the language switch in the top left, and the tops of the two working panels (daily goals and food selector) below.*

![Daily goals and food selector](docs/screenshots/goals-and-food-selector.jpeg)

*Step 01, the daily goals form, beside step 02, the food selector: calories 1,500-2,000, protein at least 60 g, fat at most 70 g, and the searchable list of Egyptian foods with each food's price per 100 g, energy and protein.*

![Optimal result](docs/screenshots/optimal-result.jpeg)

*Step 03, the result for those limits: status OPTIMAL, protein 77.2 g against the 60 g minimum, 1,742 kcal inside the 1,500-2,000 range, and a total cost of 142.43 EGP against the 300 EGP budget.*

## 10. Results

Every run in the table uses the same nutrition targets, 1,500-2,000 kcal, protein at least 60 g, fat at most 70 g and carbs at most 250 g. Only the budget changes.

| Budget (EGP) | Status | Total cost (EGP) | Calories (kcal) | Protein (g) | Foods chosen |
| --- | --- | --- | --- | --- | --- |
| 300 | OPTIMAL | 142.43 | 1,742 | 77.2 | 13 |
| 150 | TODO | TODO | TODO | TODO | TODO |
| 100 | TODO | TODO | TODO | TODO | TODO |

The first row is the run in Sections 8 and 9. At a 300 EGP budget the budget constraint does not bind: the optimum costs 142.43 EGP, less than half the allowance, so the nutrition targets decide the plan and not the money. The 150 and 100 EGP rows are left for the same request with `max_budget` changed and the other five values held fixed; they show where the budget starts to bind, and if a budget is low enough that no combination meets the nutrition targets the API returns `INFEASIBLE`, which is a result worth reporting rather than a failure.

## 11. Limitations and Future Work

- **Fractional quantities.** The model counts 100 g units and GLOP is a linear solver, so `x_i` can come back fractional and a plan can ask for 137 g of something. Rounding those quantities by hand breaks the guarantee that the constraints still hold, and re-solving with whole portions is a different, integer problem.
- **No variety or category constraints.** Nothing stops the solver from picking several near-identical foods. The run in Section 9 chooses three rice types (basmati, packaged Egyptian rice and loose Egyptian rice) next to pasta, which is optimal for cost and useless as a menu. Caps such as at most one cereal or at most one red meat are the natural fix.
- **No meal structure.** The output is one daily total, not breakfast, lunch and dinner, and it says nothing about cooking or how the foods would be combined.
- **Single day, no rotation.** The same optimal plan repeated every day would not be followed, and a multi-day model would need either per-day variety constraints or a rotation rule.
- **Nutrition data consistency.** Energy and macronutrients come from different tables, so the calorie total and the macro totals can drift by a few percent: in the run above, 4 x 77.2 + 9 x 51.7 + 4 x 232.7 gives 1,705 kcal against the reported 1,742 kcal. The optimisation is unaffected, because each constraint is applied independently, but the reported figures should be read as close rather than exact.
- **Future work.** Natural extensions are integer portions (a MILP with a fixed set of portion sizes), category caps, splitting the day into meals with their own targets, and a price refresh step so the cost side of the model keeps up with the market.

## References

Stigler, G. J. (1945). The Cost of Subsistence. *Journal of Farm Economics*, 27(2), 303-314.
