/**
 * BRD v2 workflow constants — evaluation modes, quantity units, export classes.
 * Frontend-only prototype values aligned with BRD_Nutrient_Calculator_v2_with_workflows.
 */

/** Top-level evaluation workflows (Template 2 wording). */
export const EVALUATION_WORKFLOWS = [
  {
    id: 'individual_dietary',
    label: 'Individual Dietary Evaluation',
    description:
      'Create or select a participant, capture one or more 24-hour recalls (full-day or meal-wise), calculate nutrients and review adequacy.',
    path: '/evaluation?workflow=individual_dietary',
    icon: 'person',
  },
  {
    id: 'project_dietary',
    label: 'Dietary Project / Survey Evaluation',
    description:
      'Manage a project with multiple participants, recall days, manual entry or bulk import, then analyse and export at project scale.',
    path: '/evaluation?workflow=project_dietary',
    icon: 'folder',
  },
  {
    id: 'individual_composition',
    label: 'Individual Recipe / Food Basket / Food List',
    description:
      'Build a single recipe, basket or food list, map ingredients to reference foods, calculate composition and export results.',
    path: '/evaluation?workflow=individual_composition',
    icon: 'menu_book',
  },
  {
    id: 'project_composition',
    label: 'Recipe / Basket / List Project Evaluation',
    description:
      'Create a project collection of recipes, baskets or lists; enter or import contents; calculate, publish and export consolidated outputs.',
    path: '/evaluation?workflow=project_composition',
    icon: 'inventory',
  },
];

/** BRD §5.1 Step 3 — evaluation purpose. */
export const EVALUATION_PURPOSE_OPTIONS = [
  {
    id: 'dietary',
    label: 'Dietary Intake Evaluation',
    description:
      'Assess cleaned 24-hour recall / intake data for an individual or a multi-participant survey project.',
  },
  {
    id: 'composition',
    label: 'Recipe / Food Basket / Food List Evaluation',
    description:
      'Evaluate nutrient and food-group composition of recipes, baskets or curated food lists.',
  },
];

/** BRD §5.1 Step 4 — Individual vs Project / Survey mode. */
export const EVALUATION_SCOPE_OPTIONS = [
  {
    id: 'individual',
    label: 'Individual Evaluation',
    description: 'A standalone record (one participant, recipe, basket or food list).',
  },
  {
    id: 'project',
    label: 'Project / Survey Evaluation',
    description: 'Multiple related records under a project (participants, recipes, baskets or lists).',
  },
];

/** Map BRD purpose × scope → internal workflow id. */
export function resolveWorkflowId(purposeId, scopeId) {
  if (purposeId === 'dietary' && scopeId === 'individual') return 'individual_dietary';
  if (purposeId === 'dietary' && scopeId === 'project') return 'project_dietary';
  if (purposeId === 'composition' && scopeId === 'individual') return 'individual_composition';
  if (purposeId === 'composition' && scopeId === 'project') return 'project_composition';
  return '';
}

export function purposeAndScopeFromWorkflow(workflowId) {
  switch (workflowId) {
    case 'individual_dietary':
      return { purposeId: 'dietary', scopeId: 'individual' };
    case 'project_dietary':
      return { purposeId: 'dietary', scopeId: 'project' };
    case 'individual_composition':
      return { purposeId: 'composition', scopeId: 'individual' };
    case 'project_composition':
      return { purposeId: 'composition', scopeId: 'project' };
    default:
      return { purposeId: '', scopeId: '' };
  }
}

export const EVALUATION_PURPOSES = [
  {
    id: 'individual',
    workflowId: 'individual_dietary',
    label: 'Individual Dietary Evaluation',
    description: 'Assess nutrient intake for one or more participants against RDA profiles.',
  },
  {
    id: 'project_survey',
    workflowId: 'project_dietary',
    label: 'Dietary Project / Survey Evaluation',
    description: 'Multi-participant survey with multiple recall days and import/export.',
  },
  {
    id: 'composition_individual',
    workflowId: 'individual_composition',
    label: 'Individual Recipe / Food Basket / Food List',
    description: 'Standalone recipe, food basket or food list nutrient evaluation.',
  },
  {
    id: 'composition_project',
    workflowId: 'project_composition',
    label: 'Recipe / Basket / List Project Evaluation',
    description: 'Project containing multiple recipes, baskets or food lists.',
  },
  {
    id: 'menu',
    workflowId: 'individual_dietary',
    label: 'Menu / meal evaluation',
    description: 'Evaluate a planned menu or institutional meal (e.g. MDM, hospital).',
  },
  {
    id: 'food_list',
    workflowId: 'individual_composition',
    label: 'Food list evaluation',
    description: 'Score a curated food list or market basket without day-level recalls.',
  },
  {
    id: 'recipe',
    workflowId: 'individual_composition',
    label: 'Recipe evaluation',
    description: 'Compute nutritive value of a cooked recipe / dish.',
  },
];

/** BRD household measure size variations (four sizes). */
export const MEASURE_SIZE_VARIATIONS = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
  { id: 'standard', label: 'Standard' },
];

/** BRD §5.2 quantity bounds — numeric field only (0.1 to maximum). */
export const QUANTITY_MIN = 0.1;
export const QUANTITY_MAX = 99999;

/** Step 2 of the evaluation entry point — new vs resume. */
export const EVALUATION_WORK_OPTIONS = [
  {
    id: 'new',
    label: 'Start new evaluation',
    description: 'Begin a new dietary intake or recipe / basket / food-list evaluation.',
  },
  {
    id: 'resume',
    label: 'Resume existing work',
    description: 'Open an authorized project or continue an individual evaluation already in progress.',
  },
];

/**
 * Continue-step options by purpose × mode (after §5.1 purpose and mode selection).
 * Individual dietary: meal-wise OR full-day only (§5.2).
 * Project dietary: project setup, then manual entry OR bulk import (§5.3).
 * Individual composition: recipe / basket / food list (§5.4).
 * Project composition: project setup, record types, or import (§5.5).
 */
export const EVALUATION_MODES = [
  {
    id: '24h_recall',
    purposeId: 'individual',
    workflowId: 'individual_dietary',
    label: 'Meal-wise entry',
    path: '/food-entry?mode=mealwise',
    description:
      'Enter foods by meal/eating occasion. At least two meals are required before completion.',
  },
  {
    id: 'full_day',
    purposeId: 'individual',
    workflowId: 'individual_dietary',
    label: 'Full-day food entry',
    path: '/food-entry?mode=fullday',
    description: 'Enter the entire day’s consumption without splitting by meal.',
  },
  {
    id: 'project_setup',
    purposeId: 'project_survey',
    workflowId: 'project_dietary',
    label: 'Project setup & participant register',
    path: '/projects',
    description: 'Create or select a project, collaborators, and participant register.',
  },
  {
    id: 'project_manual_entry',
    purposeId: 'project_survey',
    workflowId: 'project_dietary',
    label: 'Enter dietary records manually',
    path: '/food-entry?mode=mealwise',
    description: 'Enter cleaned recall foods for project participants (meal-wise or full-day on the entry page).',
  },
  {
    id: 'project_import',
    purposeId: 'project_survey',
    workflowId: 'project_dietary',
    label: 'Bulk import dietary records',
    path: '/import',
    description: 'Map CSV/XLSX columns to participant, recall, meal, food and quantity fields.',
  },
  {
    id: 'recipe_calc',
    purposeId: 'composition_individual',
    workflowId: 'individual_composition',
    label: 'Recipe',
    path: '/recipes',
    description: 'Add ingredients with edible quantities and compute composition.',
  },
  {
    id: 'basket_calc',
    purposeId: 'composition_individual',
    workflowId: 'individual_composition',
    label: 'Food basket',
    path: '/baskets',
    description: 'Build a basket of foods with quantities and nutrient totals.',
  },
  {
    id: 'food_list_score',
    purposeId: 'composition_individual',
    workflowId: 'individual_composition',
    label: 'Food list',
    path: '/food-lists',
    description: 'Create or open a food list and run nutrient / food-group totals.',
  },
  {
    id: 'composition_project_setup',
    purposeId: 'composition_project',
    workflowId: 'project_composition',
    label: 'Project setup & record register',
    path: '/projects',
    description: 'Create or select a project for a collection of recipes, baskets or food lists.',
  },
  {
    id: 'composition_project_recipes',
    purposeId: 'composition_project',
    workflowId: 'project_composition',
    label: 'Recipes',
    path: '/recipes',
    description: 'Open or create recipe records in the project collection.',
  },
  {
    id: 'composition_project_baskets',
    purposeId: 'composition_project',
    workflowId: 'project_composition',
    label: 'Food baskets',
    path: '/baskets',
    description: 'Open or create food-basket records in the project collection.',
  },
  {
    id: 'composition_project_lists',
    purposeId: 'composition_project',
    workflowId: 'project_composition',
    label: 'Food lists',
    path: '/food-lists',
    description: 'Open or create food-list records in the project collection.',
  },
  {
    id: 'composition_project_import',
    purposeId: 'composition_project',
    workflowId: 'project_composition',
    label: 'Enter or import contents',
    path: '/import',
    description: 'Bulk-import structured recipe, basket or food-list records.',
  },
];

/**
 * Quantity unit options for food entry (BRD §5.2).
 * Universe is closed — no “Others” option. Backend converts all to edible grams.
 */
export const QUANTITY_UNITS = [
  { id: 'g', label: 'Grams (g)', kind: 'mass', toGrams: 1 },
  { id: 'kg', label: 'Kilogram (kg)', kind: 'mass', toGrams: 1000 },
  { id: 'cup', label: 'Cup / measuring cup', kind: 'household', toGrams: null },
  { id: 'piece_small', label: 'Piece — small', kind: 'count', toGrams: null, sizeVariation: 'small' },
  { id: 'piece_medium', label: 'Piece — medium', kind: 'count', toGrams: null, sizeVariation: 'medium' },
  { id: 'piece_large', label: 'Piece — large', kind: 'count', toGrams: null, sizeVariation: 'large' },
  { id: 'piece_standard', label: 'Piece — standard', kind: 'count', toGrams: null, sizeVariation: 'standard' },
  { id: 'tbsp', label: 'Tablespoon (tbsp)', kind: 'household', toGrams: null },
  { id: 'tsp', label: 'Teaspoon (tsp)', kind: 'household', toGrams: null },
];

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'heavy', label: 'Heavy / very active' },
];

export const REPRODUCTIVE_STATUS = [
  { id: 'none', label: 'Not applicable' },
  { id: 'pregnant', label: 'Pregnant' },
  { id: 'lactating', label: 'Lactating' },
];

/** BRD 5.8 / 8.2 — original inputs, analysed results, combined, and reference subset. */
export const EXPORT_CLASSES = [
  {
    id: 'original_inputs',
    label: 'Class A — Original inputs',
    description:
      'Original participant/recall/food-entry (or recipe/basket/list) inputs: names, quantities, units, source identifiers and mappings.',
  },
  {
    id: 'analysed_results',
    label: 'Class B — Analysed results',
    description:
      'Analysed nutrient, food-group and adequacy (% of recommendation / shortfall) results, with joinable identifiers.',
  },
  {
    id: 'combined',
    label: 'Combined (Class A + B)',
    description:
      'Joinable pack: original food entries together with calculated nutrient, food-group and adequacy result tables.',
  },
  {
    id: 'reference_pack',
    label: 'Reference food subset',
    description:
      'Selected reference foods, nutrients, food groups and household measures (site/project-specific lists).',
  },
];

export const FOOD_LIST_TYPES = [
  { id: 'market_basket', label: 'Market basket' },
  { id: 'ffq', label: 'Food frequency list' },
  { id: 'menu_items', label: 'Menu item list' },
  { id: 'custom', label: 'Custom list' },
];

export const WIP_STATUSES = [
  { id: 'draft', label: 'Draft', color: 'default' },
  { id: 'in_progress', label: 'In progress', color: 'info' },
  { id: 'needs_review', label: 'Needs review', color: 'warning' },
  { id: 'blocked', label: 'Blocked / flagged', color: 'error' },
  { id: 'complete', label: 'Complete', color: 'success' },
];

/**
 * Convert quantity + unit to edible grams when possible.
 * Falls back to measure conversion when unit is household/count.
 */
export function quantityToGrams(quantity, unitId, measure) {
  const q = Number(quantity);
  if (!Number.isFinite(q) || q < QUANTITY_MIN) return null;
  if (q > QUANTITY_MAX) return null;
  const unit = QUANTITY_UNITS.find((u) => u.id === unitId);
  if (!unit) return null;
  if (unit.toGrams != null) return q * unit.toGrams;
  if (measure?.edibleGrams != null) {
    const mult = measure.multiplier != null ? Number(measure.multiplier) : 1;
    return q * Number(measure.edibleGrams) * (Number.isFinite(mult) ? mult : 1);
  }
  return null;
}

/** Clamp BRD numeric quantity to allowed range; empty string preserved while typing. */
export function clampQuantityInput(raw) {
  if (raw === '' || raw == null) return raw;
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  if (n < 0) return '0';
  if (n > QUANTITY_MAX) return String(QUANTITY_MAX);
  return raw;
}

/** Prefer a household measure matching unit / size variation for a food. */
export function findMeasureForUnit(measures, foodId, unitId) {
  const unit = QUANTITY_UNITS.find((u) => u.id === unitId);
  const list = (measures || []).filter((m) => m.foodId === foodId);
  if (!list.length) return null;
  if (unit?.sizeVariation) {
    const bySize =
      list.find((m) => m.sizeVariation === unit.sizeVariation) ||
      list.find((m) => String(m.name || '').toLowerCase().includes(unit.sizeVariation));
    if (bySize) return bySize;
  }
  const byUnitType =
    list.find((m) => m.unitType === unitId) ||
    list.find((m) => unitId?.startsWith('piece') && String(m.unitType || '').includes('piece')) ||
    list.find((m) => m.unitType === unit?.id?.replace('piece_', ''));
  return byUnitType || list[0] || null;
}
