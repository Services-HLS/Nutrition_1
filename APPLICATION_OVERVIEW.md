# Nutrient Calculator — Application Context & Section Guide

**Full name:** Nutrient Calculator – Web-Based Nutrient and Food Group Analysis System  
**Type:** Frontend-only prototype (React + Vite + Material UI)  
**Purpose:** Demonstrate a modern web replacement for the legacy DietCal desktop workflow for dietary recall capture, nutrient composition lookup, food-group analysis, and research reporting.

> **Important disclaimer:** All nutrient values, RDAs, diet diversity scores, and food composition figures in this prototype are **illustrative DEMO data**. They are **not** verified IFCT 2017 (or any other) laboratory/published values and must **not** be used for clinical, regulatory, or research-publication decisions.

---

## 1. Why this application exists

Research teams need to:

1. Capture **24-hour dietary recalls** for many participants across multiple days.
2. Map each food line to a **central reference food composition record**.
3. Convert household measures (cups, spoons, pieces) into **edible grams**.
4. Calculate **energy, macronutrients, and micronutrients**.
5. Aggregate results by **meal → recall day → participant → project**.
6. Summarise **food-group intake** and an illustrative **diet diversity score**.
7. Import/export structured datasets and generate reports.

The existing DietCal desktop tool is limited for multi-user, multi-project, web-based research work. This prototype recreates the important DietCal patterns (especially Nutrient Data Bank and Add/Edit Food Intake) in a responsive institutional web UI, while simulating backend behaviour with localStorage and mock APIs.

### Reference documents used

| Document | Role in design |
|----------|----------------|
| `BRD_Nutrient_Calculator_v1` | Modules, roles, workflows, calculation rules, import/export |
| `Nutrient_System_Proposal_HLS` | DietCal screenshots (page 3) as functional/visual reference |
| `Architecture_Overview_Nutrient_Calculator_v1.5` | Conceptual React / Node / MySQL architecture (frontend only implemented) |

---

## 2. Technology stack (what is real vs simulated)

| Layer | Implemented? | Notes |
|-------|--------------|-------|
| React + Vite + JavaScript | Yes | SPA |
| React Router | Yes | Role-aware protected routes |
| Material UI (MUI) + custom CSS | Yes | Institutional navy/teal theme, Inter font |
| Mock API services | Yes | CRUD with artificial delay |
| localStorage persistence | Yes | Survives page refresh |
| Seed / demo datasets | Yes | Projects, users, foods, recalls, etc. |
| Nutrient calculation engine | Yes | Pure JavaScript |
| CSV / XLSX / JSON import & export | Yes | Browser-side (PapaParse, SheetJS) |
| Node.js / MySQL / SAML / SharePoint / live IFCT API | **No** | Explicitly out of scope for this prototype |

---

## 3. How to run and sign in

```bash
cd nutrient-app
npm install
npm run dev
```

Open the URL shown by Vite (typically `http://127.0.0.1:5173`).

### Demo accounts

| Role | Email | Password |
|------|-------|----------|
| System Administrator | `admin@nutrient.demo` | `demo123` |
| Project Manager / Researcher | `researcher@nutrient.demo` | `demo123` |
| Data Entry Operator | `operator@nutrient.demo` | `demo123` |

Click a demo account card on the login screen to auto-fill credentials, then sign in.

---

## 4. High-level architecture (frontend)

```
┌─────────────────────────────────────────────────────────────┐
│  UI (pages + layout + common components)                    │
├─────────────────────────────────────────────────────────────┤
│  AuthContext  │  DataContext  │  permissions / formatters   │
├─────────────────────────────────────────────────────────────┤
│  services/api.js  │  calculation.js  │  importExport.js     │
├─────────────────────────────────────────────────────────────┤
│  storage.js  ←→  localStorage (`nutrient_calculator_v1`)    │
│  seedData.js (initial DEMO dataset)                         │
└─────────────────────────────────────────────────────────────┘
```

### Core folders

| Path | Responsibility |
|------|----------------|
| `src/pages/` | Screen modules (dashboard, recalls, analysis, admin, …) |
| `src/components/layout/` | App shell, sidebar, top bar, protected routes, nav config |
| `src/components/common/` | Shared UI: page header, demo banner, empty states, dialogs |
| `src/context/` | Auth + application data providers |
| `src/services/` | Mock API, calculation engine, storage, import/export |
| `src/data/seedData.js` | Demo users, foods, nutrients, projects, recalls |
| `src/utils/` | Permissions matrix, formatters |

---

## 5. Core domain model & identifiers

| Entity | Typical ID | Meaning |
|--------|------------|---------|
| Project | `PRJ-NUT-001` | Research study / survey container |
| User | `usr-researcher-001` | Person with a role |
| Participant | `P-001` | Subject within a project |
| Recall | `REC-001` | One dietary recall day for a participant |
| Food entry | `ENTRY-…` | One food line under a meal within a recall |
| Reference food | `food-rice-raw` | Central composition record |
| Recipe | Recipe ID | Multi-ingredient preparation |
| Food basket | Basket ID | Project-scoped food list / basket |
| Nutrient | Code e.g. `ENERC`, `PROTCNT` | Nutrient catalogue entry |

### Hierarchy

```
Project
  └── Participants
        └── Dietary recalls (multiple days allowed — no 2-day hard limit)
              └── Meals (Breakfast, Lunch, Snack, Dinner)
                    └── Food entries (mapped to reference foods + grams)
```

---

## 6. Calculation rules (engine behaviour)

Implemented in `src/services/calculation.js`.

### Per food line (CR-01)

```
nutrient contribution = (edible grams / 100) × reference nutrient value per 100 g
```

### Aggregation (CR-02)

- Sum contributions at meal, recall-day, participant, and project levels.
- If a nutrient value is **missing** on a mapped food, that nutrient’s total is flagged as **incomplete**.
- Missing values are **never silently treated as zero** for decision-making; warnings appear in analysis/reports.

### Food groups (CR-03)

```
food-group grams = sum of edible grams of foods assigned to that group
```

### Reproducibility (CR-04)

Results can be stamped with:

- calculation timestamp
- reference dataset version (e.g. `2026.10-DEMO`)

### Recalculation policy (CR-05)

Reference-data changes do **not** auto-overwrite completed calculations. Version Management simulates monthly refresh + notifications so a project manager can decide whether to recalculate.

### Diet Diversity Score (illustrative)

Counts how many food groups meet a configured minimum grams threshold. Clearly labelled as **demo scoring**, not a validated DDS instrument.

---

## 7. User roles & what each can do

### System Administrator (`admin`)

Focus: central configuration and reference data quality.

- Manage users and view role/permission matrix
- Maintain reference foods, nutrient catalogue, food groups, household measures
- Approve / reject proposed new foods
- Manage recipes (central), version history, audit logs, settings
- Reset demo data

### Project Manager / Researcher (`researcher`)

Focus: study design, data oversight, analysis, export.

- Create/edit/archive projects and assign team members
- Manage participants and dietary recalls
- Enter foods; propose new foods for admin approval
- Recipes, food baskets, bulk import
- Nutrient / food-group / diet-diversity analysis
- Reports and exports
- Browse reference foods and nutrient data bank

### Data Entry Operator (`operator`)

Focus: assigned-project data capture.

- See assigned projects only
- Participants, recalls, food entry
- Recipes / baskets (as permitted), bulk import
- Review validation / nutrient results
- Export and notifications
- Propose new foods (subject to approval)

Role-based navigation is defined in `src/components/layout/navConfig.js`. Permissions are enforced via `src/utils/permissions.js` and `ProtectedRoute`.

---

## 8. Application shell (shared chrome)

Present on all authenticated screens.

| Element | Function |
|---------|----------|
| **Top bar** | App logo/title, role badge, notifications bell (unread count), user profile menu (logout) |
| **Sidebar / drawer** | Role-specific navigation; collapsible on desktop; hamburger drawer on mobile |
| **Breadcrumbs** | Path context (Home → Module → Record) |
| **Demo banner** | Persistent reminder that nutrient figures are demonstration data |
| **Toasts** | Success/error feedback (notistack) |
| **Confirm dialogs** | Destructive actions (delete, archive, reset) |

---

## 9. Section-by-section functionality

Routes below are relative to the app root (e.g. `/dashboard`).

---

### 9.1 Login (`/login`)

**Purpose:** Demo authentication without real SAML/Active Directory.

**What you can do:**

- Sign in with email + password
- One-click fill for the three demo accounts
- Redirect to the intended page after login (or dashboard)

**Behind the scenes:** Mock `login()` validates against seeded users, stores session in app state + sessionStorage, writes an audit log entry.

---

### 9.2 Dashboard (`/dashboard`)

**Purpose:** Role-aware home overview.

**What you see:**

- Welcome message and current reference version
- Quick-action buttons (role-specific)
- Stat cards (projects, participants, recalls, foods, pending approvals, unread notifications — depending on role)
- Charts (e.g. average nutrient density, foods by group)
- Recent activity / recalls / notifications snippets

**Admin** leans toward approvals and reference-data health.  
**Researcher** leans toward projects, entry, analysis, export.  
**Operator** leans toward assigned work and food entry.

---

### 9.3 Users (`/users`) — Admin

**Purpose:** Manage demo user accounts.

**Functionality:**

- List users (name, email, role, status)
- Create / edit / deactivate users
- Assign roles: admin, researcher, operator

Used to demonstrate multi-user research access control.

---

### 9.4 Roles (`/roles`) — Admin

**Purpose:** Explain the permission matrix.

**Functionality:**

- View each role’s allowed actions (manage users, enter foods, approve foods, export, reset demo data, etc.)
- Educational / configuration overview for the prototype (not a live enterprise RBAC console)

---

### 9.5 Reference Foods (`/foods`, `/foods/:foodId`)

**Purpose:** Central IFCT/Indigenous-style **demo** food composition catalogue.

**List screen:**

- Search by name, code, alias
- Filter by food group and status
- Sort / paginate
- Open detail; propose or add foods (permission-dependent)

**Detail screen:**

- Standardized name, aliases, food code, group, source, source version
- Nutrient composition table **per 100 g edible**
- Missing-value indicators
- Linked household measures for that food

**Sample foods include:** rice, wheat atta, toor dal, green gram, potato, tomato, onion, milk, egg, banana, spinach, chapati, ghee, and other Indian diet examples — all labelled DEMO.

---

### 9.6 Nutrient Data Bank (`/nutrients`)

**Purpose:** DietCal-inspired nutrient catalogue and related reference tabs.

**Inspired by:** Proposal PDF DietCal “Nutrient Data Bank” screenshot.

**Functionality:**

- Tabs for Nutrients / Food Items / Food Groups / Measures / Recipes (navigation into related areas)
- Nutrient table: name, short name, unit, unit short name, code, category
- Search and category chips (Energy, Macros, Minerals, Vitamins, Other)
- View / edit nutrient metadata (admin)
- Version label for the demo reference set

This is the institutional “what nutrients exist and how they are measured” screen.

---

### 9.7 Food Groups (`/food-groups`) — Admin

**Purpose:** Maintain the grouping model used for food-group grams and diet diversity.

**Functionality:**

- List groups (cereals, pulses, green leafy vegetables, fruits, milk products, egg, flesh foods, fats/oils, sugars, etc.)
- Configure illustrative diversity minimum grams per group
- Edit group labels / thresholds used by analysis modules

---

### 9.8 Household Measures (`/measures`) — Admin

**Purpose:** Food-specific conversion of common measures into edible grams.

**Supports concepts such as:**

- Pieces, teaspoons, tablespoons, measuring cups, packets
- Quantity multipliers
- Edible portion grams

**Runtime behaviour:** On Food Entry, selecting a household measure auto-calculates net grams from the conversion table for that food.

---

### 9.9 Pending Approvals (`/approvals`) — Admin

**Purpose:** Governance for user-proposed new foods.

**Functionality:**

- Review pending food proposals
- Approve (publish into reference foods) or reject with reason
- Track approval status and related notifications

Researchers/operators **propose**; admins **decide**.

---

### 9.10 Version Management (`/versions`) — Admin

**Purpose:** Simulate monthly reference-data refresh without a real cron/MySQL pipeline.

**Functionality:**

- Version history of the demo composition dataset
- Compare old vs new nutrient values (simulated)
- Notify project managers of affected work
- Decision point: whether to recalculate completed records
- **Never** silently overwrites previous completed results

---

### 9.11 Audit Logs (`/audit-logs`) — Admin

**Purpose:** Traceability of important actions.

**Typical fields shown:**

- Action, entity type, record ID
- Details / previous vs updated context
- User, timestamp

Examples: login, project updates, food approvals, imports, settings changes.

---

### 9.12 Settings (`/settings`)

**Purpose:** Prototype configuration and safe reset.

**Functionality:**

- Application settings (e.g. default meal order)
- Demo disclaimers / reference version display
- **Demo Data Reset** — restores original seed dataset in localStorage (projects, recalls, foods, etc.)

Use Reset when experiments leave the demo in an inconsistent state.

---

### 9.13 Notifications (`/notifications`)

**Purpose:** In-app notification centre.

**Typical notification types:**

- Pending food approvals
- Reference database / version changes
- Import errors
- Project updates
- Recalculation requests

Users can open the list and mark items as read.

---

### 9.14 Projects (`/projects`, `/projects/:id`)

**Purpose:** Research project lifecycle.

**List:**

- Create, view, edit, archive, delete
- Filter by status
- Role scoping: researchers/operators see assigned/owned projects; admin can see all (where permitted)

**Project fields:**

- Project ID, name, description
- Owner, assigned users/team
- Status, creation date

**Detail:**

- Team management
- Linked participants and recall counts
- Shortcuts to participants, recalls, baskets, reports

---

### 9.15 Participants (`/participants`, `/participants/:id`)

**Purpose:** Register and inspect study subjects.

**Registration / list fields:**

- Participant ID (unique within project context)
- Project association
- Optional demographics / survey metadata (age, sex, village, school, etc.)
- Status

**Participant profile:**

- Core information
- Recall history
- Related food entries / calculation summaries
- Links into analysis and reports

---

### 9.16 Dietary Recalls (`/recalls`, `/recalls/:recallId`)

**Purpose:** Manage recall days (Stage 1 / common food-entry workflow).

**List functionality:**

- Filter by project, participant, date range
- Create recall
- View detail, open food entry, edit, delete

**Recall fields:**

- Recall ID, project, participant
- Date, sequence / day number
- Status (`draft`, `complete`, `archived`)

**Detail:**

- Meal-wise food list
- Nutrient summary for the day
- Incomplete-nutrient warnings
- Export CSV/JSON for that recall
- Jump to Edit foods

Multiple recall days per participant are supported (no artificial two-day cap).

---

### 9.17 Food Entry (`/food-entry`, `/food-entry/:recallId`, `/recalls/:recallId/entry`)

**Purpose:** Core DietCal-style **Add/Edit Food Intake** experience.

**Inspired by:** Proposal PDF DietCal Add/Edit Food Intake screenshot, modernised for web.

**Recall context panel:**

- Select project and participant
- Create new recall or edit existing
- Recall date and sequence

**Food selection panel:**

- Meal (Breakfast / Lunch / Snack / Dinner)
- Searchable reference food (name, alias, code)
- Quantity as edible grams **or** household measure (+ auto gram conversion)
- Optional time and notes
- Add / update / delete lines

**Nutrient preview:**

- Live contribution for the selected/draft food (energy, protein, fat, CHO, fibre, key micronutrients)

**Food items list:**

- All lines for the recall, grouped/shown with meal context
- Edit or delete each line
- Repeated foods across meals/days are allowed

**Actions:**

- Mark recall complete
- View recall detail

This is the primary data-capture screen for operators and researchers.

---

### 9.18 Recipes (`/recipes`, `/recipes/:id`)

**Purpose:** Multi-ingredient recipe management with nutrient roll-up.

**Functionality:**

- Unique recipe IDs and names
- Ingredient list mapped to reference foods + quantities (grams)
- Ingredient-wise nutrient contributions
- Aggregate recipe totals and per-100 g estimates
- Publishing / status
- Detail view and editing

Useful when a mixed dish is analysed from components rather than a single reference code.

---

### 9.19 Food Baskets (`/baskets`, `/baskets/:id`)

**Purpose:** Project-based food lists / baskets (e.g. ration or household basket analysis).

**Functionality:**

- Basket ID scoped to a project
- Food list with quantities
- Food-group totals and nutrient calculations
- Edit and report from basket detail

Separate from dietary recalls: baskets represent planned or household food collections rather than one person’s 24-hour intake.

---

### 9.20 Bulk Import (`/import`)

**Purpose:** Browser-side import of dietary rows from CSV/XLSX.

**Workflow:**

1. Download sample template
2. Select file
3. Validate:
   - mandatory fields
   - numeric quantities
   - project / participant IDs
   - food mapping
   - duplicates
4. Review row-level errors and successful-row preview
5. Correct and confirm import
6. Persist accepted rows to localStorage

No server upload — all processing is client-side.

---

### 9.21 Nutrient Analysis (`/analysis/nutrients`)

**Purpose:** Interactive nutrient aggregation and inspection.

**Functionality:**

- Filter by project, participant, recall
- Select nutrients of interest
- View totals with **incomplete nutrient warnings**
- Meal-wise charts (when a single recall is selected)
- Aggregate tables and recall-wise comparisons

Operator menu may label this **Validation / Results**.

---

### 9.22 Food Group Analysis (`/analysis/food-groups`)

**Purpose:** Show consumed grams by food group for selected scope.

**Functionality:**

- Project / participant / recall filters
- Gram totals per food group
- Charts/tables for group contribution patterns

Supports dietary pattern review beyond micronutrient totals.

---

### 9.23 Diet Diversity (`/analysis/diversity`)

**Purpose:** Illustrative diet diversity scoring.

**Functionality:**

- Apply configured group minimum grams
- Show which groups met / missed thresholds
- Display score vs max score with explicit methodology disclaimer

Treat scoring rules as placeholders until approved research methodology is supplied.

---

### 9.24 Reports (`/reports`)

**Purpose:** Comprehensive reporting dashboard.

**Filters:**

- Project, participant, recall
- Sample RDA / recommendation profile (demo)

**Report tabs (examples):**

- Project dashboard
- Participant-wise nutrients
- Food-wise nutrients
- Meal-wise summaries
- Recall-day reports
- Food-group summaries
- Diet diversity
- Recipe / basket reports
- Missing-data / incompleteness
- Comparison vs configurable sample dietary recommendations

Includes interactive charts and tables for presentation-ready demo outputs.

---

### 9.25 Exports (`/exports`)

**Purpose:** Download structured datasets for further analysis.

**Formats:** CSV, XLSX, JSON

**Exportable content types:**

- Original input records
- Calculated results
- Food-level breakdowns
- Participant / project summaries
- Recipes and food baskets

**Metadata preserved in exports (as applicable):**

- Project, participant, recall, food IDs
- Nutrient units
- Reference data source/version
- Calculation timestamps
- Applied filters

---

## 10. End-to-end workflows (how pieces connect)

### Workflow A — Capture a dietary recall (Stage 1)

1. Researcher creates a **Project** and assigns operators.
2. Register **Participants** under the project.
3. Create a **Dietary Recall** (date + sequence).
4. Open **Food Entry**; add meal-wise foods with grams or household measures.
5. Review nutrient preview and day list; mark recall complete.
6. Open **Nutrient Analysis** / **Reports** for that participant or project.
7. **Export** results for offline analysis.

### Workflow B — Propose a new food

1. Researcher/operator submits a new food (composition + metadata).
2. Item appears in **Pending Approvals**.
3. Admin approves or rejects.
4. On approval, food becomes available in Reference Foods and Food Entry search.

### Workflow C — Reference data refresh

1. Admin opens **Version Management** and simulates a monthly refresh.
2. Notifications alert project managers of potential impacts.
3. Managers decide whether completed records need purposeful recalculation.
4. Prior completed results are not auto-overwritten.

### Workflow D — Bulk load then analyse

1. Download template from **Bulk Import**.
2. Fill project/participant/food/quantity rows.
3. Upload, fix validation errors, confirm import.
4. Verify in Recalls / Food Entry.
5. Run analysis and export.

---

## 11. Data persistence & demo reset

| Storage | Contents |
|---------|----------|
| `localStorage` key `nutrient_calculator_v1` | Full app state: users, foods, projects, recalls, entries, recipes, baskets, approvals, notifications, audit logs, settings, session pointer |
| `sessionStorage` | Client auth user mirror for UI bootstrap |

**Demo Data Reset** (Settings) calls `resetToSeed()` and restores the original `seedData.js` dataset.

---

## 12. Design language

- Clean white / light-grey backgrounds
- Navy (`#0D3B66`) and teal (`#1B9AAA`) accents
- Inter typography
- Subtle borders, restrained cards, dense readable tables
- Responsive: sidebar drawer on mobile, scrollable tables, single-column forms
- Demo banners and incomplete-data alerts keep research ethics visible in the UI

---

## 13. What this prototype is *not*

- Not a production clinical nutrition system
- Not connected to live IFCT / Indigenous Food DB APIs
- Not real SAML / Active Directory login
- Not MySQL-backed multi-tenant hosting
- Not automatic SharePoint backup or server cron jobs
- Not a source of verified nutrient values for publication

It **is** a complete interactive frontend prototype that demonstrates the intended user experience, calculation logic, role model, and module coverage described in the BRD and architecture overview.

---

## 14. Quick route map

| Route | Section |
|-------|---------|
| `/login` | Sign in |
| `/dashboard` | Role dashboard |
| `/users` | User management |
| `/roles` | Roles & permissions |
| `/foods` | Reference foods |
| `/foods/:foodId` | Food detail |
| `/nutrients` | Nutrient Data Bank |
| `/food-groups` | Food groups |
| `/measures` | Household measures |
| `/approvals` | Pending approvals |
| `/recipes` | Recipes |
| `/recipes/:id` | Recipe detail |
| `/versions` | Version management |
| `/audit-logs` | Audit logs |
| `/settings` | Settings / demo reset |
| `/notifications` | Notification centre |
| `/projects` | Projects |
| `/projects/:id` | Project detail |
| `/participants` | Participants |
| `/participants/:id` | Participant profile |
| `/recalls` | Dietary recalls |
| `/recalls/:recallId` | Recall detail |
| `/recalls/:recallId/entry` | Food entry for recall |
| `/food-entry` | Food entry (create/edit) |
| `/baskets` | Food baskets |
| `/baskets/:id` | Basket detail |
| `/import` | Bulk import |
| `/analysis/nutrients` | Nutrient analysis |
| `/analysis/food-groups` | Food group analysis |
| `/analysis/diversity` | Diet diversity |
| `/reports` | Reports |
| `/exports` | Exports |

---

## 15. Suggested testing checklist

1. Login as each of the three demo roles; confirm nav differs.
2. Admin: open Nutrient Data Bank, Approvals, Version Management, Audit Logs, Settings Reset.
3. Researcher: create/edit a project, add a participant, create a recall, enter foods, run Nutrient Analysis, open Reports, export CSV/XLSX/JSON.
4. Operator: open assigned projects only, enter food on an existing recall, try bulk import template download.
5. Confirm missing-nutrient warnings appear where demo foods lack values.
6. Refresh the browser and confirm projects/recalls/entries still exist (localStorage).
7. Use Demo Data Reset and confirm seed state returns.

---

*Document generated for the Nutrient Calculator frontend prototype. Keep this file alongside the app for onboarding, demos, and handoff to a future backend team.*
