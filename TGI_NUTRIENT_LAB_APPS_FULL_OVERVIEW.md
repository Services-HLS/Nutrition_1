# TGI Nutrient Lab — Full Application Context
## Themes · Styles · Text · Functionalities

**Generated:** 7 December 2026  
**Product name:** TGI Nutrient Lab  
**Organisation:** The George Institute for Global Health ([georgeinstitute.org](https://www.georgeinstitute.org/))  
**Apps covered:**
1. `gi-nutrient-lab-enterprise` — Midnight Purple & Violet **console** edition  
2. `gi-nutrition-prototype` — George Institute purple + nutrition **green** edition  

Both are frontend-only React (Vite) demos with localStorage persistence (`nutrient_calculator_v1`), MUI v9, React Router, Recharts, PapaParse, SheetJS (xlsx), notistack.

---

# 1. High-level comparison

| Aspect | Enterprise (`gi-nutrient-lab-enterprise`) | Prototype (`gi-nutrition-prototype`) |
|--------|-------------------------------------------|--------------------------------------|
| Folder | `…/Nutrition/gi-nutrient-lab-enterprise` | `…/Nutrition/gi-nutrition-prototype` |
| Dev port | **5175** | **5174** |
| Visual direction | Dark midnight console: deep purple header, flat panels, IBM Plex | Warm research UI: GI website purple + green accents, Sora / Plus Jakarta |
| Border radius | Sharp console (**4–6px**) | Softer cards (**10–14px**) |
| Table headers | Light lilac (`#F7F5FB`), muted uppercase labels | Solid purple (`#6F2789`), white text |
| App bar | Dark solid `#201B35` | Light frosted white bar |
| Sidebar | Light `#FBFBFD` | White → green soft gradient |
| Scroll model | Shell locked; **only main content scrolls** | Page / document scroll |
| Branding text | TGI Nutrient Lab | TGI Nutrient Lab |
| Logos | Official TGI header wordmark + mark from georgeinstitute.org | Same logos |
| GitHub | Pushed to `Services-HLS/Nutrition_2` | Local / separate |
| Stack | React 19, Vite 8, MUI 9, Recharts, dayjs, uuid | Same |

**Shared domain:** Nutrient calculator / dietary assessment for research teams — foods, nutrients, recalls, projects, participants, recipes, baskets, food lists, analysis, imports/exports, approvals, audit, settings.

---

# 2. Shared product overview

## 2.1 Purpose
Interactive research console for:
- Capturing **24-hour dietary recalls** (full-day or meal-wise)
- Mapping foods to a **reference food / nutrient data bank**
- Calculating **nutrient totals and adequacy**
- Managing **projects, participants, recipes, baskets, food lists**
- **Bulk import / export** and reports
- Role-based **admin / researcher / operator** workflows

## 2.2 Demo accounts
| Role | Title | Email | Password |
|------|-------|-------|----------|
| admin | System Administrator | `admin@nutrient.demo` | `demo123` |
| researcher | Project Manager / Researcher | `researcher@nutrient.demo` | `demo123` |
| operator | Data Entry Operator | `operator@nutrient.demo` | `demo123` |

## 2.3 Four BRD evaluation workflows
| ID | Label | Description |
|----|-------|-------------|
| `individual_dietary` | Individual Dietary Evaluation | Participant + 24h recalls → nutrients & adequacy |
| `project_dietary` | Dietary Project / Survey Evaluation | Multi-participant project, import/export, project analysis |
| `individual_composition` | Individual Recipe / Food Basket / Food List | Single recipe/basket/list composition |
| `project_composition` | Recipe / Basket / List Project Evaluation | Project collection of recipes/baskets/lists |

Entry points: Dashboard workflow cards · `/evaluation` hub.

---

# 3. Functional modules (both apps)

Routes and capabilities are essentially aligned.

## 3.1 Authentication & shell
- `/login` — split login (TGI wordmark + product name, demo account picker)
- Protected shell: top bar, sidebar (desktop), mobile drawer + bottom nav
- Session stored in localStorage; Sign out clears session

## 3.2 Dashboard (`/dashboard`)
- Welcome / workspace overview (collapsible in enterprise; default collapsed)
- Quick actions by role
- Four evaluation workflow cards
- Role responsibilities
- Stat cards (projects, participants, recalls, foods, approvals, unread)
- Charts: average nutrient density, foods by group
- Recent activity & recent recalls

## 3.3 Data Bank
| Path | Function | Roles |
|------|----------|-------|
| `/nutrients` | Nutrient data bank (codes, units, values) | All |
| `/foods` | Reference foods list / search | All |
| `/foods/:foodId` | Food detail & nutrient cells | All |
| `/food-groups` | Food group taxonomy | Admin |
| `/measures` | Household / katori / spoon measures | Admin |
| `/recipes` | Recipe library | Admin, Researcher |
| `/recipes/:id` | Recipe detail, ingredients, publish request | Admin, Researcher |
| `/baskets` | Food baskets | Admin, Researcher |
| `/baskets/:id` | Basket detail | Admin, Researcher |
| `/approvals` | Approve / reject / request changes | Admin |
| `/versions` | Reference DB version management | Admin |

## 3.4 Research operations
| Path | Function |
|------|----------|
| `/evaluation` | Evaluation wizard / hub (workflow picker + steps) |
| `/projects` | Project list (CRUD, assignment) |
| `/projects/:id` | Project detail, assignments, linked work |
| `/participants` | Participant registry |
| `/participants/:id` | Participant profile / linked recalls |
| `/recalls` | Dietary recall list |
| `/recalls/:id` | Recall summary |
| `/recalls/:id/entry` · `/food-entry` | Meal-wise food entry UI |
| `/food-lists` · `/food-lists/:listId` | Curated food lists + totals |
| `/work-queue` | Open work / flagged items |
| `/import` | Bulk CSV/XLSX import + column mapping |
| `/analysis/nutrients` | Nutrient analysis views |
| `/analysis/food-groups` | Food-group analysis |
| `/analysis/diversity` | Diet diversity scoring |
| `/reports` | Report catalogue |
| `/exports` | Class A/B style exports |

## 3.5 Administration
| Path | Function | Roles |
|------|----------|-------|
| `/users` | Create / edit / activate / deactivate users | Admin |
| `/roles` | Role overview / matrix | Admin |
| `/settings` | App name, reference version, prefs | Admin |
| `/audit-logs` | Audit trail | Admin |
| `/notifications` | In-app notifications | All |

## 3.6 Role responsibilities (UI copy)
**Admin:** Manage users and roles · reference foods · food groups & measures · approvals · versions & audit · work queue · settings  

**Researcher:** Projects · assign team · participants · evaluation / lists / recalls / recipes / baskets · publish requests · analysis · Class A/B exports  

**Operator:** Assigned projects only · participants · recalls with quantity+unit · food lists / evaluation · bulk import · work queue · exports per permissions  

## 3.7 Core calculation / data behaviours
- Nutrient cells per food (codes such as ENERC, PROTCNT, FAT, CHOCDF, FIBTG, CA, FE, …)
- Quantity × household measure → gram equivalent → nutrient totals
- Missing-value / flagged recalculation awareness via work queue
- Seed demo data + settings (`appName: TGI Nutrient Lab`, reference version e.g. `2026.10`)
- Storage key: `nutrient_calculator_v1` (merge + legacy appName migration)

---

# 4. Enterprise app — theme & styles
**Path:** `gi-nutrient-lab-enterprise`  
**Theme file:** `src/theme.js`  
**Global CSS:** `src/index.css`  
**Fonts (index.html):** IBM Plex Sans · IBM Plex Serif  

## 4.1 Design intent
“Premium Scientific Enterprise – **Midnight Purple & Violet** console style.”  
Flat white panels, hairline borders, dark top bar, light sidebar, content-only scroll.

## 4.2 Colour tokens

### MUI / JS (`theme.js` → `giTokens`)
| Token | Hex | Use |
|-------|-----|-----|
| PRIMARY | `#201B35` | Header, primary buttons, dialog titles, h1–h4 |
| SECONDARY | `#6041A5` | Secondary actions, focus rings, accents |
| ACCENT | `#9B82DC` | Tab indicator, icon hover, soft accents |
| BG | `#EEECF4` | App background |
| SURFACE | `#FFFFFF` | Cards / papers |
| TEXT | `#1F1A2E` | Body text |
| MUTED | `#6A6480` | Captions, table head labels |
| BORDER | `#D9D2E6` | Dividers, outlines |
| PRIMARY_SOFT | `#EAE4F6` | Chip / hover fills |
| ACCENT_SOFT | `#F2EEFA` | Soft hover / zebra hover |
| Success | `#2E7D57` / light `#E8F5EE` | Active status |
| Warning | `#B7791F` / `#FFF6E5` | Warnings |
| Error | `#B42318` | Errors |

### CSS variables (`:root`)
```
--gi-primary: #201b35
--gi-secondary: #6041a5
--gi-accent: #9b82dc
--gi-bg: #eeecf4
--gi-surface: #ffffff
--gi-text: #1f1a2e
--gi-muted: #6a6480
--gi-border: #d9d2e6
--gi-primary-soft: #eae4f6
--gi-accent-soft: #f2eefa
--gi-header / --gi-brand: #201b35
--gi-sidebar: 232px
--gi-mobile-nav: 64px
```

## 4.3 Typography
| Style | Font | Weight / size notes |
|-------|------|---------------------|
| Body / UI | IBM Plex Sans | 0.9rem / 0.825rem body |
| Display headings (h1, h2, h4) | IBM Plex Serif | 600, letter-spacing −0.02em, color PRIMARY |
| Buttons | IBM Plex Sans | no uppercase transform, weight 650 |
| Subtitle2 | Uppercase micro-label | 0.72rem, tracking 0.08em, MUTED |

## 4.4 Shape & components
- `shape.borderRadius`: **6**
- Buttons: radius **4**, no elevation
- Paper / Card: radius **6**, **1px border**, **no shadow**
- Table head: `#F7F5FB`, muted uppercase, 2px bottom border
- Table zebra: `#FAF9FC`; hover: ACCENT_SOFT
- Dialog title: solid PRIMARY background, white text
- Drawer paper: `#FBFBFD`
- Inputs: shrink labels, white label chip background, focus border SECONDARY

## 4.5 Layout / CSS utility classes
| Class | Role |
|-------|------|
| `.gi-app-shell` | Full viewport column; overflow hidden |
| `.gi-app-body` | Flex row under header |
| `.gi-app-sidebar` | Fixed-width; own overflow |
| `.gi-app-main` | **Only** vertical scroll region |
| `.page-content` | Max-width 1400px content pad |
| `.gi-login-page` | Login scroll container |
| `.dc-panel` / `.gi-card` | Flat panel with header rule |
| `.gi-page-header` | Title block with primary bottom rule |
| `.gi-brand-mark` | White padded logo tile; `object-fit: contain` |
| `.gi-header-logo` | Official white TGI wordmark (dark bars) |
| `.gi-hero-band` | Dashboard welcome band |
| `.gi-quick-chip` | Quick action buttons on hero |
| `.gi-feature-tile` | Login feature rows |
| `.gi-account-card` | Demo account picker cards |
| `.gi-mobile-bottom` | Mobile bottom nav in shell |
| `.gi-toolbar` | Filter / action toolbars |
| `.gi-logo-loader` | Loading spinner + logo |

## 4.6 Login (enterprise) — copy & structure
**Left (dark gradient `#0C0715 → #201B35 → #6041A5`):**
- Logo: `/tgi-header-logo.svg` (official white wordmark)
- Product name under logo: **TGI Nutrient Lab**
- H1: **Dietary assessment built for research teams**
- Support: *Capture recalls, map foods, and review nutrient adequacy in one research console.*
- Feature tiles: Food composition data bank · 24-hour dietary recall entry · Nutrient & food-group analysis

**Right (light form card):**
- Header: **Sign in**
- Helper: *Choose a demo account to fill credentials. Password: demo123*
- Fields: Email · Password
- CTA: **Enter console**
- Section: **Sample accounts** (Admin / Researcher / Operator cards)

## 4.7 Key UI text strings (enterprise)
- App / titles: `TGI Nutrient Lab`, `Research console`, `Console edition`
- Document titles: `Sign in · TGI Nutrient Lab`, `Dashboard · TGI Nutrient Lab`, `Users · TGI Nutrient Lab`
- Workspace overview (collapsible, default **hidden**)
- Page examples: Users — *Create accounts, assign roles, and activate or deactivate users*
- Buttons: New user · Enter console · Deactivate / Activate · Save · Cancel

## 4.8 Assets
| File | Source / use |
|------|----------------|
| `public/tgi-header-logo.svg` | Site header logo (white wordmark) |
| `public/tgi-logo.svg` / `gi-logo.svg` | Colour mark (sidebar, mobile, loader) |
| `public/favicon.ico` | Official TGI favicon |

---

# 5. Prototype app — theme & styles
**Path:** `gi-nutrition-prototype`  
**Theme file:** `src/theme.js`  
**Global CSS:** `src/index.css`  
**Fonts (index.html):** Plus Jakarta Sans · Sora  

## 5.1 Design intent
Palette aligned to **The George Institute website** + **nutrition green** accents.  
Headers stay solid purple (no mixed purple/green gradients on headers). Green used for sidebar wash, success, selected tabs, outlined button hover, icon hover.

## 5.2 Colour tokens

### MUI / JS
| Token | Hex | Use |
|-------|-----|-----|
| PURPLE | `#6F2789` | Primary, table heads, dialog titles |
| PURPLE_DARK | `#422467` | Headings, AppBar text |
| PURPLE_DEEPER | `#26153B` | Deep accents / login gradients |
| PURPLE_SOFT | `#E9DFED` | Soft fills |
| GREEN | `#1F7A4D` | Secondary, success, tab indicator |
| GREEN_DARK | `#145C39` | Secondary hover / selected |
| GREEN_SOFT | `#E6F5EE` | Soft green fills / zebra hover |
| BLUE | `#7FACEB` | Soft brand blue (CSS) |
| BORDER | `#E2D8EA` | Borders |
| BG | `#F7F5F9` | Page background (+ radial washes) |
| TEXT | `#333132` | Body |
| MUTED | `#4D4D4F` | Secondary text |
| Error | `#9C2538` | GI Mexican Red accent |
| Warning | `#C47A0A` | Warnings |

### CSS variables
```
--gi-purple: #6f2789
--gi-purple-dark: #422467
--gi-purple-deeper: #26153b
--gi-purple-soft: #e9dfed
--gi-green: #1f7a4d
--gi-green-dark: #145c39
--gi-green-soft: #e6f5ee
--gi-blue: #7faceb
--gi-border: #e2d8ea
--gi-bg: #f7f5f9
--gi-text: #333132
--gi-muted: #4d4d4f
--gi-header: #6f2789
--gi-brand: #422467
```

## 5.3 Typography
| Style | Font |
|-------|------|
| Body / UI | Plus Jakarta Sans |
| Headings h1–h4 | **Sora** (700/650), color PURPLE_DARK |
| Buttons | Plus Jakarta Sans, no uppercase |

## 5.4 Shape & components
- `shape.borderRadius`: **12**
- Buttons: radius **10**, slight lift on hover (`translateY(-1px)`), soft purple/green shadows
- Paper / Card: radius **14**, light shadow `0 2px 10px rgba(38,21,59,0.04)`; card hover lifts
- Table head: **solid purple**, white text
- Table hover: GREEN_SOFT
- AppBar: translucent white + blur
- Drawer: white → GREEN_SOFT vertical wash
- Dialog title: solid PURPLE
- Tabs: green indicator; selected text GREEN_DARK
- IconButton hover: scale + GREEN_SOFT

## 5.5 Body background
Fixed dual radial gradients (purple wash top-left, green wash top-right) for atmosphere — unlike enterprise flat BG.

## 5.6 Layout notes
- `.page-content` max-width **1280px**
- Document-level scroll (not enterprise shell isolation)
- Mobile bottom nav typically **fixed**
- Same logo assets: `tgi-header-logo.svg`, `gi-logo.svg`, favicon

## 5.7 Login (prototype) — copy
Same structure as enterprise split login:
- Official TGI wordmark
- **TGI Nutrient Lab** under logo
- Headline: Dietary assessment built for research teams
- Feature tiles + white Sign in card + sample accounts

---

# 6. Style contrast cheat-sheet

| Element | Enterprise | Prototype |
|---------|------------|-----------|
| Primary | Midnight `#201B35` | Website purple `#6F2789` |
| Accent secondary | Violet `#6041A5` | Nutrition green `#1F7A4D` |
| Fonts | IBM Plex Sans + Serif | Plus Jakarta + Sora |
| Radii | 4–6 (console) | 10–14 (soft) |
| Shadows | None (flat) | Soft elevation |
| Table head | Lilac + muted text | Purple + white text |
| Top bar | Dark solid | Light glass |
| Scroll | Main pane only | Whole page |
| Feel | Ops console / research IDE | Marketing-aligned research portal |

---

# 7. Tech stack (both)

```
React 19 + Vite 8
MUI 9 (@mui/material, @mui/icons-material, Emotion)
react-router-dom 7
recharts
notistack
dayjs, uuid
papaparse, xlsx, file-saver
oxlint (lint)
```

**Scripts**
- Enterprise: `npm run dev` → http://localhost:5175  
- Prototype: `npm run dev` → http://localhost:5174  

**Data:** Frontend-only demo API in `src/services/api.js` + `storage.js` + `seedData.js`.

---

# 8. Branding & logos

Pulled from https://www.georgeinstitute.org/ :
- Header wordmark: `/themes/custom/tgi/assets/images/header/tgi-header-logo.svg`
- Compact mark: `/themes/custom/tgi/assets/images/footer/tgi-logo-small.svg`
- Favicon: site `favicon.ico`

In-app usage:
- Dark surfaces → white **header logo**
- Light surfaces / tiles → colour **mark** (`gi-logo.svg`)
- Product label under logo on login: **TGI Nutrient Lab**

---

# 9. File map (important paths)

```
gi-nutrient-lab-enterprise/          gi-nutrition-prototype/
  index.html                           index.html
  src/theme.js                         src/theme.js
  src/index.css                        src/index.css
  src/App.jsx                          src/App.jsx
  src/pages/Login.jsx                  src/pages/Login.jsx
  src/pages/Dashboard.jsx              src/pages/Dashboard.jsx
  src/components/layout/AppShell.jsx   …
  src/components/layout/navConfig.js   …
  src/data/workflowConstants.js        …
  src/data/seedData.js                 …
  src/utils/permissions.js             …
  src/services/{api,storage,calculation,importExport}.js
  public/{tgi-header-logo,tgi-logo,gi-logo,favicon}.svg|.ico
```

---

# 10. Summary

Both applications implement the same **TGI Nutrient Lab** dietary research product (roles, BRD workflows, food/nutrient/recall/project modules).  

They differ mainly in **visual language**:
- **Enterprise** = midnight purple console (IBM Plex, flat, dark chrome, content-only scroll).  
- **Prototype** = George Institute purple + nutrition green (Sora/Jakarta, softer cards, green accents, page scroll).  

Shared branding, demo accounts, evaluation workflows, and functional surface area make them sibling frontends of one research console concept.

---

*Document covers themes, CSS tokens, typography, UI copy, modules, roles, and style differences for both apps under `C:\Users\yadav\OneDrive\Desktop\Nutrition`.*
