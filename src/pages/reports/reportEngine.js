/**
 * Reports engine — hierarchical nutritional analysis helpers.
 * Hierarchy: Participant → Meal → Food Group → Food Item → Nutrients
 */
import { calculateFoodEntryNutrients } from '../../services/calculation.js';

export const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export const DEFAULT_NUTRIENT_CODES = [
  'ENERC',
  'PROTCNT',
  'FAT',
  'CHOCDF',
  'FIBTG',
  'FE',
  'CA',
  'VITC',
  'VITA',
];

export const DEFAULT_FOOD_GROUP_IDS = [
  'fg-cereals',
  'fg-pulses',
  'fg-glv',
  'fg-oveg',
  'fg-fruits',
  'fg-milk',
  'fg-flesh',
  'fg-fats',
];

function round(value, decimals = 2) {
  if (value == null || !Number.isFinite(Number(value))) return null;
  const f = 10 ** decimals;
  return Math.round(Number(value) * f) / f;
}

/**
 * Build filtered line-level rows with nutrient contributions.
 */
export function buildReportLines({
  projects = [],
  participants = [],
  recalls = [],
  entries = [],
  foods = [],
  foodGroups = [],
  nutrients = [],
  filters = {},
}) {
  const {
    projectId = '',
    participantIds = [],
    dateFrom = '',
    dateTo = '',
    meals = [],
    foodGroupIds = [],
    foodIds = [],
    nutrientCodes = [],
  } = filters;

  const foodById = Object.fromEntries((foods || []).map((f) => [f.foodId, f]));
  const groupById = Object.fromEntries((foodGroups || []).map((g) => [g.id, g]));
  const participantById = Object.fromEntries(
    (participants || []).map((p) => [p.participantId, p])
  );
  const projectById = Object.fromEntries((projects || []).map((p) => [p.id, p]));
  const recallById = Object.fromEntries((recalls || []).map((r) => [r.recallId, r]));
  const nutrientList =
    nutrientCodes?.length > 0
      ? (nutrients || []).filter((n) => nutrientCodes.includes(n.code))
      : nutrients || [];

  const mealSet = meals?.length ? new Set(meals) : null;
  const groupSet = foodGroupIds?.length ? new Set(foodGroupIds) : null;
  const foodSet = foodIds?.length ? new Set(foodIds) : null;
  const participantSet = participantIds?.length ? new Set(participantIds) : null;

  const lines = [];

  for (const entry of entries || []) {
    const recall = recallById[entry.recallId];
    if (!recall) continue;
    if (projectId && recall.projectId !== projectId) continue;
    if (participantSet && !participantSet.has(recall.participantId)) continue;
    if (dateFrom && recall.date && recall.date < dateFrom) continue;
    if (dateTo && recall.date && recall.date > dateTo) continue;

    const meal = entry.meal || 'Unspecified';
    if (mealSet && !mealSet.has(meal)) continue;

    const food = foodById[entry.foodId];
    if (foodSet && !foodSet.has(entry.foodId)) continue;
    const groupId = food?.foodGroupId || '';
    if (groupSet && !groupSet.has(groupId)) continue;

    const calc = calculateFoodEntryNutrients(entry, food, nutrientList);
    const participant = participantById[recall.participantId];
    const project = projectById[recall.projectId];
    const group = groupById[groupId];

    const nutrientValues = {};
    for (const n of nutrientList) {
      const v = calc.contributions?.[n.code];
      nutrientValues[n.code] = v == null ? null : round(v, n.code === 'ENERC' ? 1 : 2);
    }

    lines.push({
      projectId: recall.projectId,
      projectName: project?.name || recall.projectId,
      participantId: recall.participantId,
      participantName: participant?.name || recall.participantId,
      recallId: recall.recallId,
      recallDate: recall.date,
      meal,
      entryId: entry.entryId,
      foodId: entry.foodId,
      foodName: food?.name || entry.foodId,
      foodCode: food?.code || '',
      foodGroupId: groupId,
      foodGroupName: group?.name || groupId || 'Unmapped',
      foodGroupCode: group?.code || '',
      edibleGrams: Number.isFinite(Number(entry.grams)) ? round(entry.grams, 1) : null,
      nutrients: nutrientValues,
      incomplete: !!calc.incomplete,
    });
  }

  return { lines, nutrientList };
}

export function aggregateByNutrient(lines, nutrientList) {
  return (nutrientList || []).map((n) => {
    let sum = 0;
    let count = 0;
    let missing = 0;
    for (const line of lines) {
      const v = line.nutrients?.[n.code];
      if (v == null || !Number.isFinite(Number(v))) {
        missing += 1;
        continue;
      }
      sum += Number(v);
      count += 1;
    }
    return {
      code: n.code,
      name: n.shortName || n.name || n.code,
      fullName: n.name,
      unit: n.unitShort || '',
      category: n.category || '',
      total: count ? round(sum, n.code === 'ENERC' ? 1 : 2) : null,
      contributingLines: count,
      missingLines: missing,
      lineCount: lines.length,
    };
  });
}

export function aggregateByFoodGroup(lines, nutrientList) {
  const map = new Map();
  for (const line of lines) {
    const key = line.foodGroupId || 'unmapped';
    if (!map.has(key)) {
      map.set(key, {
        foodGroupId: key,
        foodGroupName: line.foodGroupName,
        foodGroupCode: line.foodGroupCode,
        entryCount: 0,
        totalGrams: 0,
        foodIds: new Set(),
        nutrients: {},
      });
    }
    const row = map.get(key);
    row.entryCount += 1;
    row.totalGrams += Number(line.edibleGrams) || 0;
    if (line.foodId) row.foodIds.add(line.foodId);
    for (const n of nutrientList || []) {
      const v = line.nutrients?.[n.code];
      if (v == null || !Number.isFinite(Number(v))) continue;
      row.nutrients[n.code] = (row.nutrients[n.code] || 0) + Number(v);
    }
  }
  return [...map.values()]
    .map((row) => {
      const nutrients = {};
      for (const n of nutrientList || []) {
        const v = row.nutrients[n.code];
        nutrients[n.code] = v == null ? null : round(v, n.code === 'ENERC' ? 1 : 2);
      }
      return {
        foodGroupId: row.foodGroupId,
        foodGroupName: row.foodGroupName,
        foodGroupCode: row.foodGroupCode,
        entryCount: row.entryCount,
        uniqueFoods: row.foodIds.size,
        totalGrams: round(row.totalGrams, 1),
        nutrients,
      };
    })
    .sort((a, b) => (b.totalGrams || 0) - (a.totalGrams || 0));
}

export function aggregateByFoodItem(lines, nutrientList) {
  const map = new Map();
  for (const line of lines) {
    const key = line.foodId || line.foodName;
    if (!map.has(key)) {
      map.set(key, {
        foodId: line.foodId,
        foodName: line.foodName,
        foodCode: line.foodCode,
        foodGroupName: line.foodGroupName,
        entryCount: 0,
        totalGrams: 0,
        meals: new Set(),
        nutrients: {},
      });
    }
    const row = map.get(key);
    row.entryCount += 1;
    row.totalGrams += Number(line.edibleGrams) || 0;
    if (line.meal) row.meals.add(line.meal);
    for (const n of nutrientList || []) {
      const v = line.nutrients?.[n.code];
      if (v == null || !Number.isFinite(Number(v))) continue;
      row.nutrients[n.code] = (row.nutrients[n.code] || 0) + Number(v);
    }
  }
  return [...map.values()]
    .map((row) => {
      const nutrients = {};
      for (const n of nutrientList || []) {
        const v = row.nutrients[n.code];
        nutrients[n.code] = v == null ? null : round(v, n.code === 'ENERC' ? 1 : 2);
      }
      return {
        foodId: row.foodId,
        foodName: row.foodName,
        foodCode: row.foodCode,
        foodGroupName: row.foodGroupName,
        entryCount: row.entryCount,
        totalGrams: round(row.totalGrams, 1),
        meals: [...row.meals].join(', '),
        nutrients,
      };
    })
    .sort((a, b) => (b.totalGrams || 0) - (a.totalGrams || 0));
}

export function summarizeLines(lines, nutrientList) {
  const participants = new Set(lines.map((l) => l.participantId));
  const meals = new Set(lines.map((l) => l.meal));
  const foods = new Set(lines.map((l) => l.foodId));
  const groups = new Set(lines.map((l) => l.foodGroupId));
  const byNutrient = aggregateByNutrient(lines, nutrientList);
  const energy = byNutrient.find((n) => n.code === 'ENERC')?.total ?? null;
  const protein = byNutrient.find((n) => n.code === 'PROTCNT')?.total ?? null;
  return {
    lineCount: lines.length,
    participantCount: participants.size,
    mealCount: meals.size,
    foodCount: foods.size,
    groupCount: groups.size,
    energy,
    protein,
  };
}

export function flattenNutrientColumns(rows, nutrientList, baseKeys = []) {
  return (rows || []).map((row) => {
    const out = {};
    for (const key of baseKeys) out[key] = row[key];
    for (const n of nutrientList || []) {
      const label = `${n.shortName || n.code}${n.unitShort ? ` (${n.unitShort})` : ''}`;
      out[label] = row.nutrients?.[n.code] ?? null;
    }
    return out;
  });
}

export function buildExportSheets({
  mode,
  lines,
  nutrientList,
  meta = {},
}) {
  const sheets = [];
  const metaRows = [
    {
      field: 'Exported at',
      value: meta.exportedAt || new Date().toISOString(),
    },
    { field: 'Project', value: meta.projectName || meta.projectId || 'All' },
    {
      field: 'Participants',
      value: (meta.participantLabels || []).join('; ') || 'All selected',
    },
    { field: 'Meals', value: (meta.meals || []).join(', ') || 'All' },
    {
      field: 'Food groups',
      value: (meta.foodGroupLabels || []).join('; ') || 'All',
    },
    {
      field: 'Nutrients',
      value: (nutrientList || []).map((n) => n.code).join(', '),
    },
    { field: 'Report mode', value: mode },
    { field: 'Record count', value: lines.length },
  ];
  sheets.push({ name: 'Report_config', rows: metaRows });

  if (mode === 'nutrient' || mode === 'all') {
    sheets.push({
      name: 'Nutrient_wise',
      rows: aggregateByNutrient(lines, nutrientList).map((r) => ({
        Nutrient_code: r.code,
        Nutrient: r.name,
        Unit: r.unit,
        Category: r.category,
        Total: r.total,
        Contributing_lines: r.contributingLines,
        Missing_lines: r.missingLines,
      })),
    });
  }

  if (mode === 'food_group' || mode === 'all') {
    sheets.push({
      name: 'Food_group_wise',
      rows: flattenNutrientColumns(aggregateByFoodGroup(lines, nutrientList), nutrientList, [
        'foodGroupName',
        'foodGroupCode',
        'entryCount',
        'uniqueFoods',
        'totalGrams',
      ]),
    });
  }

  if (mode === 'food_item' || mode === 'all') {
    sheets.push({
      name: 'Food_item_wise',
      rows: flattenNutrientColumns(aggregateByFoodItem(lines, nutrientList), nutrientList, [
        'foodName',
        'foodCode',
        'foodGroupName',
        'entryCount',
        'totalGrams',
        'meals',
      ]),
    });
  }

  if (mode === 'line' || mode === 'all') {
    sheets.push({
      name: 'Line_level',
      rows: flattenNutrientColumns(lines, nutrientList, [
        'projectName',
        'participantId',
        'participantName',
        'recallId',
        'recallDate',
        'meal',
        'foodGroupName',
        'foodName',
        'foodCode',
        'edibleGrams',
      ]),
    });
  }

  return sheets.filter((s) => (s.rows || []).length > 0);
}
