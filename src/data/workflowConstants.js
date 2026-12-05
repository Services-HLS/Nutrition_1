/**
 * BRD v2 workflow constants — evaluation modes, quantity units, export classes.
 * Frontend-only prototype values aligned with BRD_Nutrient_Calculator_v2_with_workflows.
 */

export const EVALUATION_PURPOSES = [
  {
    id: 'individual',
    label: 'Individual diet evaluation',
    description: 'Assess nutrient intake for one or more participants against RDA profiles.',
  },
  {
    id: 'menu',
    label: 'Menu / meal evaluation',
    description: 'Evaluate a planned menu or institutional meal (e.g. MDM, hospital).',
  },
  {
    id: 'food_list',
    label: 'Food list evaluation',
    description: 'Score a curated food list or market basket without day-level recalls.',
  },
  {
    id: 'recipe',
    label: 'Recipe evaluation',
    description: 'Compute nutritive value of a cooked recipe / dish.',
  },
];

export const EVALUATION_MODES = [
  {
    id: '24h_recall',
    purposeId: 'individual',
    label: '24-hour dietary recall',
    path: '/food-entry',
    description: 'Enter foods consumed in the previous 24 hours by meal.',
  },
  {
    id: 'food_frequency',
    purposeId: 'individual',
    label: 'Food frequency / list intake',
    path: '/food-lists',
    description: 'Attach a food list and quantities for frequency-style evaluation.',
  },
  {
    id: 'menu_day',
    purposeId: 'menu',
    label: 'Single-day menu',
    path: '/food-entry?mode=menu',
    description: 'Build a one-day institutional or household menu.',
  },
  {
    id: 'food_list_score',
    purposeId: 'food_list',
    label: 'Food list nutrient score',
    path: '/food-lists',
    description: 'Create or open a food list and run nutrient totals.',
  },
  {
    id: 'recipe_calc',
    purposeId: 'recipe',
    label: 'Recipe calculator',
    path: '/recipes',
    description: 'Open recipes to compute per-serving nutrients.',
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
