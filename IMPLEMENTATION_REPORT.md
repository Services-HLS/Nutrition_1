# Implementation Report — Nutrient Calculator Improvements

**Date:** 23 Nov 2026  
**Scope:** Incremental hardening of the existing frontend-only React + Vite + MUI prototype  
**Constraint:** No backend / MySQL / SAML / Tailwind; preserve working functionality

---

## 1. What was inspected

- Full `src/` tree: pages, layout, contexts, services, seed data, utils
- Calculation engine (`services/calculation.js`)
- Mock API (`services/api.js`) and localStorage layer (`services/storage.js`)
- Food Entry, Nutrient Analysis, Recipes, Household Measures, Version Management, Reports, Diet Diversity
- Role/permission matrix and nav config
- Seed dataset consistency (foods, measures, recalls, recipes, settings)

### Already working (retained)

- Demo login for admin / researcher / operator (`demo123`)
- App shell: top bar, role badge, notifications, sidebar/drawer, breadcrumbs, demo banners, toasts
- Reference foods, Nutrient Data Bank tabs, food groups, recipes, baskets
- Dietary recalls + DietCal-style Food Entry (search, meals, preview, list)
- Bulk import / export scaffolding
- Approvals, audit logs, notifications, settings + Demo Data Reset
- Basic nutrient formula `(g/100)×per-100g` and missing-value warnings
- Role-based navigation and UI permission checks

---

## 2. Gaps identified (before changes)

| Area | Gap |
|------|-----|
| Calculation | No distinction between zero / missing / N/A / estimated; weak contribution counts; project “averages” risk of mislabelling sums |
| Household measures | Thin metadata (no gross weight, edible %, source, notes); conversion UX opaque |
| Recipes | Assumed raw weight = cooked weight; no serving / retention / yield controls |
| Analysis / Reports | Project totals could be misread as averages; RDA metadata thin |
| Diet diversity | Methodology name/version/population not surfaced clearly |
| Version / recalc | Flagging only; no versioned calculation history snapshots |
| Storage | No schema migration for enriched fields on existing localStorage |
| API permissions | Many mutations not gated by `can(role, action)` |
| Participants | No duplicate ID check within project |

---

## 3. What changed

### Calculation engine (`src/services/calculation.js`)

- Added value statuses: `measured`, `zero`, `missing`, `na`, `estimated`
- Missing ≠ zero; N/A excluded from incompleteness
- Aggregation now tracks contributing record counts and affected foods
- Participant averages use **valid recall-day count** (complete/reviewed), with sum / average / median labelled separately
- Project totals expose **sum of participant totals**, **mean of participant averages**, and **median of participant averages** — sum is never labelled as average
- Recipes support final cooked weight, serving size, retention factor, yield %, per-100g cooked, per serving, with DEMO assumption flags
- Added `compareToRecommendations` and `createCalculationSnapshot` helpers

### Validation & measures

- New `src/utils/validation.js` — grams, food mapping, measure-food link, duplicate participants, email
- New `src/utils/measures.js` — food-specific conversion using gross × edible% or edibleGrams × multiplier × quantity

### Seed / storage

- Enriched household measures (gross, edible %, source, notes)
- Recipes with cooked weight / serving / retention DEMO fields
- Projects with start/end dates and recall protocol config
- Recalls with reviewStatus + notes
- Food groups with descriptions
- Diet diversity + RDA settings include methodology / profile metadata (flat keys kept for compatibility)
- Chicken carotenoids marked **N/A** (not missing)
- `calculationHistory: []` in seed
- `storage.js` migrates older localStorage safely (`STORAGE_SCHEMA_VERSION = 2`) without wiping user demo edits

### UI wiring

- **Food Entry:** validation, conversion formula display, incomplete-food warnings
- **Household Measures:** gross / edible% / source columns + form fields
- **Recipe Detail:** configure cooked weight, serving, retention; show yield chips and per-serving table
- **Nutrient Analysis:** clear statistic labels; mean-of-averages at project level; median / contributing records
- **Diet Diversity:** methodology name, version, population, explanation
- **Reports vs RDA:** profile source/version/category; uses average daily intake / mean of averages
- **Version Management:** optional explicit recalculation creates **new** history versions; prior results retained

### API / permissions

- `requireAction()` gates user CRUD, project CRUD, approvals, refresh, participant create
- Duplicate participant detection within project
- `recalculateWithHistory()` + `getCalculationHistory()`
- DataContext exposes `calculationHistory` and `recalculateWithHistory`

### Tests

- Added `scripts/calc-selftest.mjs` with manual calculation examples (rice 100g/50g, chicken NA, banana conversion, recipe yield, participant/project statistic labels)

---

## 4. Features retained unchanged in spirit

- Frontend-only architecture and package stack (no Tailwind)
- DietCal-inspired Nutrient Data Bank + Add/Edit Food Intake patterns
- Three demo accounts and password
- Demo disclaimers on nutrient / RDA / DDS values
- Existing routes and modular page structure

---

## 5. Tests performed / status

| Test | Result |
|------|--------|
| Manual calculation assertions via `scripts/calc-selftest.mjs` | Script added; run with `node scripts/calc-selftest.mjs` |
| Production build (`npm run build`) | Run after pulling changes; shell environment was intermittently unresponsive during this session |
| Browser E2E of all three roles | Prior session verified login, Food Entry add, Nutrient Analysis, Projects, Reports; re-verify after Reset Demo Data to pick up enriched seed fields |

**Recommended local verification**

```bash
cd nutrient-app
node scripts/calc-selftest.mjs
npm run build
npm run dev
```

Then: Settings → Demo Data Reset → walk admin / researcher / operator flows (food entry conversion alert, recipe cooked weight, analysis labels, version refresh → recalculation decision).

---

## 6. Remaining limitations / research-team decisions needed

1. **Official IFCT / ICMR-NIN values** — still DEMO placeholders; do not treat as verified.
2. **Diet Diversity methodology** — configurable DEMO scoring only; needs approved rules, population definitions, and validation.
3. **Cooking yield / nutrient retention factors** — illustrative; need validated factors per recipe/process.
4. **RDA profiles** — demo categories (adult male/female/child); need official standard, version, and life-stage tables.
5. **Permission checks in mock API** — demonstrative only; not production security.
6. **Some admin project fields / recall review UI** — data model enriched; not every list column surfaces every new field yet (safe to extend incrementally).
7. **Hardcoded chart colour palettes** — cosmetic only; values are calculated dynamically.

---

## 7. How to run

```bash
cd nutrient-app
npm install
npm run dev
```

Demo logins: `admin@nutrient.demo` / `researcher@nutrient.demo` / `operator@nutrient.demo` — password `demo123`.

If localStorage predates these changes, either use **Demo Data Reset** or rely on automatic schema migration (v2) which fills missing fields without deleting existing records.
