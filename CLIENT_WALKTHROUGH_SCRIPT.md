# Nutrient Calculator — Client Walkthrough Script

**Audience:** Clients / stakeholders  
**Duration:** ~35–45 minutes (full demo) · ~20 minutes (short version)  
**Presenter tip:** Speak the **bold lines** as your spoken script. Use the **[Do]** lines as click actions. Keep one browser window ready and sign out between roles.

---

## Before you start

1. Open the application (local: `npm run dev` → usually `http://127.0.0.1:5173`, or your Vercel URL).
2. Have this credentials card visible (or memorised):

| # | Role | Email | Password |
|---|------|-------|----------|
| 1 | System Administrator | `admin@nutrient.demo` | `demo123` |
| 2 | Project Manager / Researcher | `researcher@nutrient.demo` | `demo123` |
| 3 | Data Entry Operator | `operator@nutrient.demo` | `demo123` |

3. On login, click a **sample account** card to auto-fill, then click **Sign in**.

---

## Part 0 — Opening (2 minutes)

**“Welcome. Today I’ll walk you through the Nutrient Calculator — a web-based system for dietary assessment and planning.**

**It is designed as a modern web successor to legacy DietCal-style workflows: capture 24-hour dietary recalls, map foods to a composition data bank, convert household measures to edible grams, calculate nutrients, and support research reporting.**

**There are three logins. Each person sees a different dashboard, menu, and set of permissions. Same demo password for all: demo123.**

**I’ll show Administrator first, then Researcher, then Operator — the way a real project would run.”**

---

## Part 1 — Login screen (1 minute)

**[Do]** Open the app (signed out).

**“This is the sign-in page. On the left is product branding. On the right you choose a sample account or type credentials.**

**I’ll click System Administrator.”**

**[Do]** Click **System Administrator** sample card → **Sign in**.

---

# ROLE 1 — System Administrator  
*(admin@nutrient.demo / demo123)*

## 1.1 Dashboard (2 minutes)

**“Signed in as System Administrator. Notice the role chip in the top bar, and this workspace panel listing administrator responsibilities.”**

**Point out:**
- Welcome + role title  
- Quick actions: Approvals, Users, Reference Foods, Settings  
- Stat cards: projects, participants, recalls, foods, pending approvals, notifications  

**“Administrators own the reference data, users, approvals, versions, and settings — not day-to-day food entry for every recall.”**

**Navigation overview:**

**“Across the top you see three DietCal-style modules:**
1. **Data Bank** — nutrients, foods, groups, measures, recipes  
2. **Diet Analysis** — projects, recalls, food intake, analysis  
3. **Utilities** — exports, settings, users, roles, approvals, versions, audit  

**The icon ribbon under each tab changes by role. Admin sees everything.”**

---

## 1.2 Users & Roles (3 minutes)

**[Do]** Utilities → **Users**

**“Here the administrator creates and manages user accounts — researchers and operators — and their status.”**

**[Do]** Open a user if useful → explain name, email, role, status.

**[Do]** Utilities → **Roles**

**“This is the permission matrix. Admin, Researcher, and Operator each have a fixed set of actions. Labels can be edited for clarity; grants stay role-based.”**

**Say clearly:**  
**“Operators cannot manage users. Researchers cannot change roles. Only Admin can.”**

---

## 1.3 Nutrient Data Bank (3 minutes)

**[Do]** Data Bank → **Nutrients**

**“This is the nutrient catalogue — DietCal’s Nutrient Data Bank idea. Columns show nutrient name, short name, unit name, and unit short name — for example energy, protein, iron, vitamin C.”**

**[Do]** Search or filter by category → open one nutrient (view/edit if admin).

**“Administrators can maintain labels and units. Calculation later uses these codes — ENERC, PROTCNT, FE, and so on.”**

---

## 1.4 Food Items (Reference Foods) (3 minutes)

**[Do]** Data Bank → **Food Items**

**“These are central composition records. Each food has a code, name, aliases, food group, and nutrients per 100 grams.”**

**[Do]** Click one food → **Click to view details** / open detail.

**“On the detail page you see the full nutrient profile. Admin can edit or add foods. Researchers and operators can propose new foods for approval.”**

**[Do]** Optionally click **Add Food Item** and show the form briefly (don’t need to save).

---

## 1.5 Food Groups & Household Measures (3 minutes)

**[Do]** Data Bank → **Food Groups**

**“Food groups drive filtering, food-group analysis, and diet-diversity scoring. Admin configures group names and minimum grams used in diversity rules.”**

**[Do]** Data Bank → **Size Measure** (or Katori / Spoons)

**“Household measures map cups, spoons, pieces, and katoris to edible grams — food-specific where needed. During recall entry, operators pick a measure and the system converts to net edible grams.”**

**[Do]** Show one measure row (e.g. cup of rice / piece of banana).

---

## 1.6 Approvals (2 minutes)

**[Do]** Utilities → **Approvals**

**“When a researcher or operator proposes a new food, it lands here. Admin reviews and approves or rejects. Approved foods join the reference bank for everyone.”**

**[Do]** Open a pending item if present → show Approve / Reject actions.

---

## 1.7 Version Management & Audit Logs (2 minutes)

**[Do]** Utilities → **Versions**

**“Reference data versions are tracked. Admin can simulate a monthly refresh — advancing the version label and notifying teams. Completed historical calculations are not silently overwritten.”**

**[Do]** Utilities → **Audit Logs**

**“Audit logs record who did what — creating recalls, submitting foods, refreshing versions — for institutional accountability.”**

---

## 1.8 Settings (2 minutes)

**[Do]** Utilities → **Settings**

**“Application name, meal order, sample RDA profiles, and diet-diversity thresholds are configured here. Admin can also reset seed data if the demo needs a clean slate.”**

**Closing for Admin:**  
**“That’s the Administrator: users, reference data, measures, approvals, versions, audit, and settings. Next — the Project Manager / Researcher.”**

**[Do]** Account menu → **Sign out**.

---

# ROLE 2 — Project Manager / Researcher  
*(researcher@nutrient.demo / demo123)*

## 2.1 Login & Dashboard (2 minutes)

**[Do]** Click **Priya Sharma / Project Manager / Researcher** → **Sign in**.

**“Now we’re Priya Sharma — Project Manager / Researcher. Look at the ribbon: no Users, Roles, Approvals, Versions, Audit, or Settings. Those stay with Admin.”**

**“The dashboard shows research-focused quick actions: Projects, Participants, Nutrient Analysis, Reports, Exports — plus this role’s responsibilities.”**

---

## 2.2 Projects (3 minutes)

**[Do]** Diet Analysis → **Projects**

**“Researchers create and manage research projects — the container for participants, recalls, and baskets.”**

**[Do]** Open a project (e.g. rural household / school meal project).

**Point out:**
- Project name, status, dates  
- Protocol notes (target recall days, meals)  
- Team members / assigned operators  
- Linked participants  

**“Researchers assign operators to projects so data entry stays scoped.”**

---

## 2.3 Participants (Subjects) (2 minutes)

**[Do]** Diet Analysis → **Add / Edit Subject** (Participants)

**“Participants — or subjects — belong to a project. Researchers register them with identifiers and demographics as needed.”**

**[Do]** Open one participant → show linked recalls.

---

## 2.4 Dietary Recalls & Food Intake (5 minutes)

**[Do]** Diet Analysis → **Dietary Recalls**

**“A dietary recall is one 24-hour intake day for one participant. Status can be draft or complete.”**

**[Do]** Create or open a recall → **Edit foods** / go to **Add / Edit Food Intake**.

**Walk the DietCal-style form:**

1. **Project** and **Subject** (required)  
2. **Create new** OR **Edit existing** intake record  
3. **Date / sequence**  
4. **Select food item** (search by name, code, alias)  
5. **Measure type** — edible portion grams OR household measure  
6. **Net edible grams**  
7. **Meal** (Breakfast / Lunch / Snack / Dinner)  
8. **Add to List**  

**“As foods are added, you get a live nutrient preview and a food-items list with validation flags. Missing nutrient values are never treated as zero — incompleteness is flagged.”**

**[Do]** Add 1–2 foods if time allows → show list + preview → optionally **Mark complete**.

---

## 2.5 Recipes & Food Baskets (3 minutes)

**[Do]** Data Bank → **Add Recipe** (Recipes)

**“Recipes are multi-ingredient preparations. Researchers set ingredients, cooked yield, servings, and optional retention factors. The system calculates recipe nutrients from component foods.”**

**[Do]** Open one recipe briefly.

**[Do]** Utilities → **Food Baskets**

**“Food baskets are project-scoped collections of foods — useful for school meals or household baskets. Nutrient totals can be summarised across the basket.”**

---

## 2.6 Analysis & Reports (4 minutes)

**[Do]** Diet Analysis ribbon → **By Nutrient Intake**

**“Nutrient analysis aggregates energy and nutrients at item, meal, recall, participant, or project level — with filters.”**

**[Do]** **By Food Group**

**“Food-group analysis shows edible grams by group — cereals, pulses, fruits, and so on.”**

**[Do]** **Diet Diversity**

**“Diet diversity counts how many food groups meet configured minimum grams — an illustrative research score based on settings Admin maintains.”**

**[Do]** **Reports**

**“Reports include dashboards, food-group summaries, and comparisons against sample RDA profiles for selected populations.”**

---

## 2.7 Propose food, Import, Export (3 minutes)

**[Do]** Data Bank → **Food Items** → Propose / Add if available

**“Researchers can submit new food records. They go to Admin’s approval queue — not straight into the live bank.”**

**[Do]** Diet Analysis → **Bulk Import**

**“Bulk import accepts structured CSV/Excel for recalls or related datasets, with validation feedback.”**

**[Do]** Utilities → **Exports**

**“Exports download JSON/CSV/XLSX for analysis outside the tool — with optional metadata such as reference version and export time.”**

**Closing for Researcher:**  
**“Researcher owns the study: projects, subjects, recalls, recipes, baskets, analysis, reports, and exports. Last role — Data Entry Operator.”**

**[Do]** Sign out.

---

# ROLE 3 — Data Entry Operator  
*(operator@nutrient.demo / demo123)*

## 3.1 Login & Dashboard (2 minutes)

**[Do]** Click **Ravi Kumar / Data Entry Operator** → **Sign in**.

**“Operator login. The menu is narrower: assigned projects, participants, recalls, food entry, bulk import, nutrient validation, and exports. No full reports suite, no recipes/baskets management, no admin tools.”**

**“Dashboard quick actions match field work: Assigned Projects, Dietary Recalls, Food Entry, Bulk Import, Validation.”**

---

## 3.2 Assigned projects & participants (2 minutes)

**[Do]** **Projects**

**“Operators only work within projects assigned to them — not the full organisation catalogue.”**

**[Do]** **Add / Edit Subject**

**“They can register or update participants as permitted for those projects.”**

---

## 3.3 Core workflow — Food Entry (5 minutes)

**[Do]** **Add / Edit Food Intake**

**“This is the operator’s main screen — the same DietCal-inspired intake form.**

**Typical day:**
1. Select project and subject  
2. Create or open today’s recall  
3. Choose meal  
4. Search food  
5. Enter grams OR pick household measure × number of times  
6. Add to list  
7. Repeat for all meals  
8. Mark complete when done  

**Nutrient preview helps catch gaps immediately. Incomplete foods are flagged for review.”**

**[Do]** Demonstrate one food with **household measure**, then one with **grams**.

---

## 3.4 Bulk import & validation (3 minutes)

**[Do]** **Bulk Import**

**“For larger batches, operators import files. The system validates rows and reports errors — for example missing grams.”**

**[Do]** **By Nutrient Intake** (Validation)

**“Operators review calculation results and validation — confirming totals look sensible before researchers run full reports.”**

---

## 3.5 Export (1 minute)

**[Do]** **Exports**

**“Operators can export according to their permissions — typically the datasets they work on — without accessing admin configuration.”**

**Closing for Operator:**  
**“Operator is the high-volume data-entry role: accurate recalls, measures, import, validation, and permitted export.”**

**[Do]** Sign out.

---

## Part 4 — End-to-end story (3 minutes)

**“Putting it together as one story:**

1. **Admin** prepares the data bank — nutrients, foods, groups, measures — and creates user accounts.  
2. **Researcher** creates a project, assigns an operator, registers participants, and defines protocol.  
3. **Operator** enters 24-hour recalls using grams or household measures.  
4. System calculates nutrients; missing values stay missing and are flagged.  
5. **Researcher** runs nutrient and food-group analysis, diet diversity, and reports; exports for publication prep.  
6. If a new food appears in the field, **Operator/Researcher** proposes it; **Admin** approves it into the bank.  
7. **Admin** manages versions and audit for governance.

**Three logins. Clear separation of duties. One shared calculation and data model.”**

---

## Part 5 — Closing & Q&A (2 minutes)

**“This prototype is a frontend demonstration — React web UI with local demo data — designed to show workflows and permissions before a full backend, institutional authentication, and verified food-composition integration.**

**I’m happy to take questions — on roles, recall entry, calculation, analysis, or deployment.”**

### Suggested Q&A answers

| Question | Answer |
|----------|--------|
| Is this IFCT official data? | No — seed values are illustrative for demo only. |
| Can roles be customised? | Labels yes; permission grants are fixed per role in this prototype. |
| Mobile? | Responsive web UI; ribbon becomes a menu on small screens. |
| Where is data stored? | Browser localStorage in this prototype; production would use a secured backend database. |
| Multi-user concurrent? | Prototype is single-browser demo; architecture is prepared for multi-user server later. |

---

## Short version (20 minutes)

If time is limited, run this path only:

1. **Opening** (Part 0)  
2. **Admin:** Dashboard → Foods → Measures → Approvals → Settings (skip deep audit)  
3. **Researcher:** Projects → Food Intake (add 1 food) → Nutrient Analysis → Export  
4. **Operator:** Food Intake with household measure → Validation  
5. **End-to-end story** + closing  

---

## Presenter checklist

- [ ] App loads; sample accounts visible  
- [ ] Admin login works; role chip shows **Admin**  
- [ ] Researcher login hides admin ribbon items  
- [ ] Operator login hides recipes/reports/admin  
- [ ] Food Entry: grams + household measure both work  
- [ ] Sign out between every role  
- [ ] Avoid promising verified IFCT figures  
- [ ] Keep password reminder: **demo123** for all three  

---

## One-page credentials handout (print if useful)

```
Nutrient Calculator — Demo Logins
Password for all: demo123

1) System Administrator
   admin@nutrient.demo
   → Users, Data Bank, Approvals, Versions, Settings

2) Project Manager / Researcher
   researcher@nutrient.demo
   → Projects, Participants, Recalls, Analysis, Reports, Export

3) Data Entry Operator
   operator@nutrient.demo
   → Assigned projects, Food Entry, Import, Validation, Export
```
