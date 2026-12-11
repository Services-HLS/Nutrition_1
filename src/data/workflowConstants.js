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

export const EVALUATION_MODES = [
  {
    id: '24h_recall',
    purposeId: 'individual',
    workflowId: 'individual_dietary',
    label: '24-hour dietary recall (meal-wise)',
    path: '/food-entry?mode=mealwise',
    description: 'Enter foods by meal. Meal-wise recall requires at least two meals before completion.',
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
    label: 'Open / create dietary project',
    path: '/projects',
    description: 'Set up project, collaborators and participant register.',
  },
  {
    id: 'project_import',
    purposeId: 'project_survey',
    workflowId: 'project_dietary',
    label: 'Bulk import dietary records',
    path: '/import',
    description: 'Map CSV/XLSX columns and import participant/recall/entry rows.',
  },
  {
    id: 'project_analysis',
    purposeId: 'project_survey',
    workflowId: 'project_dietary',
    label: 'Project nutrient analysis',
    path: '/analysis/nutrients',
    description: 'Review aggregated nutrient and food-group results for the project.',
  },
  {
    id: 'recipe_calc',
    purposeId: 'composition_individual',
    workflowId: 'individual_composition',
    label: 'Recipe calculator',
    path: '/recipes',
    description: 'Add ingredients, yield and compute per-serving nutrients.',
  },
  {
    id: 'basket_calc',
    purposeId: 'composition_individual',
    workflowId: 'individual_composition',
    label: 'Food basket calculator',
    path: '/baskets',
    description: 'Build a basket of foods with quantities and nutrient totals.',
  },
  {
    id: 'food_list_score',
    purposeId: 'composition_individual',
    workflowId: 'individual_composition',
    label: 'Food list nutrient score',
    path: '/food-lists',
    description: 'Create or open a food list and run nutrient totals.',
  },
  {
    id: 'composition_project_setup',
    purposeId: 'composition_project',
    workflowId: 'project_composition',
    label: 'Composition project workspace',
    path: '/projects',
    description: 'Create/select a project that holds multiple recipes, baskets or lists.',
  },
  {
    id: 'composition_project_import',
    purposeId: 'composition_project',
    workflowId: 'project_composition',
    label: 'Import recipe / basket / list pack',
    path: '/import',
    description: 'Bulk-import structured composition records into the project.',
  },
  {
    id: 'food_frequency',
    purposeId: 'individual',
    workflowId: 'individual_dietary',
    label: 'Food frequency / list intake',
    path: '/food-lists',
    description: 'Attach a food list and quantities for frequency-style evaluation.',
  },
  {
    id: 'menu_day',
    purposeId: 'menu',
    workflowId: 'individual_dietary',
    label: 'Single-day menu',
    path: '/food-entry?mode=menu',
    description: 'Build a one-day institutional or household menu.',
  },
];

/** Quantity unit options for food entry (BRD: numeric + unit dropdown). */
export const QUANTITY_UNITS = [
  { id: 'g', label: 'Gram (g)', kind: 'mass', toGrams: 1 },
  { id: 'kg', label: 'Kilogram (kg)', kind: 'mass', toGrams: 1000 },
  { id: 'ml', label: 'Millilitre (ml)', kind: 'volume', toGrams: 1 },
  { id: 'l', label: 'Litre (L)', kind: 'volume', toGrams: 1000 },
  { id: 'tsp', label: 'Teaspoon', kind: 'household', toGrams: null },
  { id: 'tbsp', label: 'Tablespoon', kind: 'household', toGrams: null },
  { id: 'cup', label: 'Cup / katori', kind: 'household', toGrams: null },
  { id: 'piece', label: 'Piece / number', kind: 'count', toGrams: null },
  { id: 'serving', label: 'Serving', kind: 'count', toGrams: null },
  { id: 'bowl', label: 'Bowl', kind: 'household', toGrams: null },
  { id: 'glass', label: 'Glass', kind: 'household', toGrams: null },
  { id: 'pinch', label: 'Pinch', kind: 'household', toGrams: null },
  { id: 'handful', label: 'Handful', kind: 'household', toGrams: null },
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

export const EXPORT_CLASSES = [
  {
    id: 'study_analysis',
    label: 'Class A — Study / analysis export',
    description: 'Participant, recall, entry, and calculated nutrient rows for research analysis.',
  },
  {
    id: 'reference_pack',
    label: 'Class B — Reference data pack',
    description: 'Foods, nutrients, groups, and household measures for reference sharing.',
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
  if (!Number.isFinite(q) || q <= 0) return null;
  const unit = QUANTITY_UNITS.find((u) => u.id === unitId);
  if (!unit) return null;
  if (unit.toGrams != null) return q * unit.toGrams;
  if (measure?.edibleGrams != null) {
    const mult = measure.multiplier != null ? Number(measure.multiplier) : 1;
    return q * Number(measure.edibleGrams) * (Number.isFinite(mult) ? mult : 1);
  }
  return null;
}
