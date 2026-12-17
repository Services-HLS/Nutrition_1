import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import fileSaver from 'file-saver';

const saveAs = fileSaver?.saveAs || fileSaver;

/** BRD §8.1 import kinds supported by the prototype. */
export const IMPORT_TYPES = [
  {
    id: 'dietary_recall',
    label: 'Dietary recall',
    description: 'Participant / recall / meal food entries (grams or household units).',
  },
  {
    id: 'recipe',
    label: 'Recipe ingredients',
    description: 'Recipe records with ingredient food IDs and edible quantities.',
  },
  {
    id: 'basket',
    label: 'Food basket',
    description: 'Basket items with food mapping and quantities.',
  },
  {
    id: 'food_list',
    label: 'Food list',
    description: 'Curated food-list items for frequency / market-basket scoring.',
  },
  {
    id: 'reference_food',
    label: 'Reference food pack',
    description: 'New reference foods for validation and approval (authorized users).',
  },
];

const REQUIRED_RECALL_FIELDS = [
  'participantId',
  'recallDate',
  'meal',
];

const SAMPLE_HEADERS = [
  'projectId',
  'participantId',
  'recallDate',
  'meal',
  'foodCode',
  'foodName',
  'quantity',
  'unitId',
  'grams',
  'notes',
];

const COMPOSITION_HEADERS = [
  'recordId',
  'recordName',
  'projectId',
  'foodCode',
  'foodName',
  'quantity',
  'unitId',
  'grams',
  'notes',
];

const REFERENCE_FOOD_HEADERS = [
  'foodCode',
  'foodName',
  'foodGroupId',
  'aliases',
  'source',
  'notes',
];

/**
 * Parse a CSV string or File into row objects.
 * @param {string|File|Blob} input
 * @returns {Promise<{ data: object[], errors: object[] }>}
 */
export function parseCSV(input) {
  return new Promise((resolve) => {
    const complete = (results) => {
      resolve({
        data: results.data || [],
        errors: (results.errors || []).map((e) => ({
          row: typeof e.row === 'number' ? e.row + 1 : null,
          message: e.message || 'CSV parse error',
          code: e.code || 'CSV_PARSE',
        })),
      });
    };

    if (typeof input === 'string') {
      const results = Papa.parse(input, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        transformHeader: (h) => String(h || '').trim(),
      });
      complete(results);
      return;
    }

    Papa.parse(input, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      transformHeader: (h) => String(h || '').trim(),
      complete,
      error: (err) => {
        resolve({
          data: [],
          errors: [{ row: null, message: err?.message || 'CSV read failed', code: 'CSV_READ' }],
        });
      },
    });
  });
}

/**
 * Parse an XLSX File/ArrayBuffer into row objects (first sheet).
 * @param {File|Blob|ArrayBuffer} input
 * @returns {Promise<{ data: object[], errors: object[] }>}
 */
export async function parseXLSX(input) {
  try {
    let buffer;
    if (input instanceof ArrayBuffer) {
      buffer = input;
    } else if (input && typeof input.arrayBuffer === 'function') {
      buffer = await input.arrayBuffer();
    } else {
      return {
        data: [],
        errors: [{ row: null, message: 'Unsupported XLSX input', code: 'XLSX_INPUT' }],
      };
    }

    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return {
        data: [],
        errors: [{ row: null, message: 'Workbook has no sheets', code: 'XLSX_EMPTY' }],
      };
    }
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
    return { data, errors: [] };
  } catch (err) {
    return {
      data: [],
      errors: [{ row: null, message: err?.message || 'XLSX parse failed', code: 'XLSX_PARSE' }],
    };
  }
}

function normalizeKey(row, ...keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  return '';
}

function resolveFood(foods, foodCode, foodName) {
  const foodByCode = new Map(foods.map((f) => [String(f.code).toLowerCase(), f]));
  const foodByName = new Map(foods.map((f) => [String(f.name).toLowerCase(), f]));
  let food = null;
  if (foodCode) food = foodByCode.get(foodCode.toLowerCase()) || null;
  if (!food && foodName) food = foodByName.get(foodName.toLowerCase()) || null;
  return food;
}

/**
 * Resolve edible grams from explicit grams or quantity + unit / household measure.
 */
function resolveImportGrams(raw, food, measures = []) {
  const gramsRaw = normalizeKey(raw, 'grams', 'amount_g', 'Grams');
  const quantityRaw = normalizeKey(raw, 'quantity', 'qty', 'Quantity');
  const unitId = normalizeKey(raw, 'unitId', 'unit', 'unit_id', 'Unit') || 'g';

  if (gramsRaw !== '') {
    const grams = Number(gramsRaw);
    if (!Number.isFinite(grams) || grams <= 0) {
      return { grams: null, quantity: null, unitId, error: 'grams must be a positive number' };
    }
    return {
      grams,
      quantity: quantityRaw !== '' ? Number(quantityRaw) : grams,
      unitId: unitId || 'g',
      error: null,
    };
  }

  if (quantityRaw === '') {
    return { grams: null, quantity: null, unitId, error: 'Provide grams or quantity + unit' };
  }

  const quantity = Number(quantityRaw);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { grams: null, quantity: null, unitId, error: 'quantity must be a positive number' };
  }

  if (unitId === 'g' || unitId === 'gram' || unitId === 'grams') {
    return { grams: quantity, quantity, unitId: 'g', error: null };
  }
  if (unitId === 'kg') {
    return { grams: quantity * 1000, quantity, unitId: 'kg', error: null };
  }

  if (food?.foodId && measures.length) {
    const measure =
      measures.find(
        (m) =>
          m.foodId === food.foodId &&
          (m.unitType === unitId ||
            String(m.name || '').toLowerCase().includes(String(unitId).toLowerCase()) ||
            (unitId.startsWith('piece') && String(m.unitType || '').includes('piece')))
      ) || measures.find((m) => m.foodId === food.foodId);
    if (measure?.edibleGrams != null) {
      const mult = Number(measure.multiplier) || 1;
      return {
        grams: quantity * Number(measure.edibleGrams) * mult,
        quantity,
        unitId,
        measureId: measure.measureId,
        error: null,
      };
    }
  }

  return {
    grams: null,
    quantity,
    unitId,
    error: `Cannot convert unit "${unitId}" to grams for this food — supply grams or a matching household measure`,
  };
}

/**
 * Validate import rows for the selected BRD import type.
 *
 * @param {object[]} rows
 * @param {{
 *   foods?: Array,
 *   projects?: Array,
 *   participants?: Array,
 *   measures?: Array,
 *   importType?: string,
 * }} [context]
 */
export function validateImportRows(rows, context = {}) {
  const importType = context.importType || 'dietary_recall';
  if (importType === 'recipe' || importType === 'basket' || importType === 'food_list') {
    return validateCompositionImportRows(rows, context, importType);
  }
  if (importType === 'reference_food') {
    return validateReferenceFoodRows(rows, context);
  }
  return validateDietaryRecallRows(rows, context);
}

function validateDietaryRecallRows(rows, context = {}) {
  const validRows = [];
  const errors = [];
  const foods = context.foods || [];
  const projects = context.projects || [];
  const participants = context.participants || [];
  const measures = context.measures || [];

  const projectIds = new Set(projects.map((p) => p.id));
  const participantById = new Map(participants.map((p) => [p.participantId, p]));

  (rows || []).forEach((raw, index) => {
    const rowNum = index + 2;
    const rowErrors = [];

    const projectId = normalizeKey(raw, 'projectId', 'project_id', 'ProjectId') || null;
    const participantId = normalizeKey(raw, 'participantId', 'participant_id', 'ParticipantId');
    const recallDate = normalizeKey(raw, 'recallDate', 'date', 'recall_date', 'Date');
    let meal = normalizeKey(raw, 'meal', 'Meal');
    const foodCode = normalizeKey(raw, 'foodCode', 'food_code', 'code', 'FoodCode');
    const foodName = normalizeKey(raw, 'foodName', 'food_name', 'FoodName');
    const notes = normalizeKey(raw, 'notes', 'Notes') || null;
    const dishDescription =
      normalizeKey(raw, 'dishDescription', 'dish', 'menu', 'description') || null;

    for (const field of REQUIRED_RECALL_FIELDS) {
      const value = { participantId, recallDate, meal }[field];
      if (!value) rowErrors.push(`Missing required field: ${field}`);
    }

    if (!foodCode && !foodName) {
      rowErrors.push('Missing foodCode/name — provide foodCode or foodName');
    }

    if (recallDate && Number.isNaN(Date.parse(recallDate))) {
      rowErrors.push('recallDate is not a valid date');
    }

    const allowedMeals = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Full day'];
    if (meal) {
      const mealNorm = meal.toLowerCase().replace(/[_-]+/g, ' ');
      if (mealNorm === 'fullday' || mealNorm === 'full day') meal = 'Full day';
      if (!allowedMeals.includes(meal)) {
        rowErrors.push(`meal must be one of: ${allowedMeals.join(', ')}`);
      }
    }

    if (projects.length && projectId && !projectIds.has(projectId)) {
      rowErrors.push(`Unknown projectId: ${projectId}`);
    }

    if (participants.length && participantId) {
      const participant = participantById.get(participantId);
      if (!participant) {
        rowErrors.push(`Unknown participantId: ${participantId}`);
      } else if (projectId && participant.projectId && participant.projectId !== projectId) {
        rowErrors.push(`participantId ${participantId} does not belong to project ${projectId}`);
      }
    }

    const food = resolveFood(foods, foodCode, foodName);
    if (foods.length && (foodCode || foodName) && !food) {
      rowErrors.push(`Food not found for code/name: ${foodCode || foodName}`);
    }

    const resolved = resolveImportGrams(raw, food, measures);
    if (resolved.error) rowErrors.push(resolved.error);

    if (rowErrors.length) {
      for (const message of rowErrors) {
        errors.push({ row: rowNum, message, code: 'VALIDATION' });
      }
      return;
    }

    validRows.push({
      importType: 'dietary_recall',
      projectId: projectId || null,
      participantId,
      recallDate,
      meal,
      foodCode: food?.code || foodCode || null,
      foodName: food?.name || foodName || null,
      foodId: food?.foodId || null,
      grams: resolved.grams,
      quantity: resolved.quantity,
      unitId: resolved.unitId,
      measureId: resolved.measureId || null,
      notes,
      dishDescription,
      sourceRow: rowNum,
    });
  });

  return { validRows, errors };
}

function validateCompositionImportRows(rows, context, importType) {
  const validRows = [];
  const errors = [];
  const foods = context.foods || [];
  const projects = context.projects || [];
  const measures = context.measures || [];
  const projectIds = new Set(projects.map((p) => p.id));

  (rows || []).forEach((raw, index) => {
    const rowNum = index + 2;
    const rowErrors = [];
    const recordId = normalizeKey(raw, 'recordId', 'recipeId', 'basketId', 'listId', 'id');
    const recordName = normalizeKey(raw, 'recordName', 'recipeName', 'basketName', 'listName', 'name');
    const projectId = normalizeKey(raw, 'projectId', 'project_id') || null;
    const foodCode = normalizeKey(raw, 'foodCode', 'food_code', 'code');
    const foodName = normalizeKey(raw, 'foodName', 'food_name');
    const notes = normalizeKey(raw, 'notes') || null;

    if (!recordId && !recordName) {
      rowErrors.push('Missing recordId/recordName');
    }
    if (!foodCode && !foodName) {
      rowErrors.push('Missing foodCode/name');
    }
    if (projects.length && projectId && !projectIds.has(projectId)) {
      rowErrors.push(`Unknown projectId: ${projectId}`);
    }

    const food = resolveFood(foods, foodCode, foodName);
    if (foods.length && (foodCode || foodName) && !food) {
      rowErrors.push(`Food not found for code/name: ${foodCode || foodName}`);
    }

    const resolved = resolveImportGrams(raw, food, measures);
    if (resolved.error) rowErrors.push(resolved.error);

    if (rowErrors.length) {
      for (const message of rowErrors) {
        errors.push({ row: rowNum, message, code: 'VALIDATION' });
      }
      return;
    }

    validRows.push({
      importType,
      recordId: recordId || null,
      recordName: recordName || recordId,
      projectId,
      foodCode: food?.code || foodCode || null,
      foodName: food?.name || foodName || null,
      foodId: food?.foodId || null,
      grams: resolved.grams,
      quantity: resolved.quantity,
      unitId: resolved.unitId,
      notes,
      sourceRow: rowNum,
    });
  });

  return { validRows, errors };
}

function validateReferenceFoodRows(rows, context = {}) {
  const validRows = [];
  const errors = [];
  const foods = context.foods || [];
  const existingCodes = new Set(foods.map((f) => String(f.code).toLowerCase()));

  (rows || []).forEach((raw, index) => {
    const rowNum = index + 2;
    const rowErrors = [];
    const foodCode = normalizeKey(raw, 'foodCode', 'code');
    const foodName = normalizeKey(raw, 'foodName', 'name');
    const foodGroupId = normalizeKey(raw, 'foodGroupId', 'food_group_id', 'group');
    const aliases = normalizeKey(raw, 'aliases', 'alias');
    const source = normalizeKey(raw, 'source') || 'Imported pack';
    const notes = normalizeKey(raw, 'notes') || null;

    if (!foodCode) rowErrors.push('Missing foodCode');
    if (!foodName) rowErrors.push('Missing foodName');
    if (foodCode && existingCodes.has(foodCode.toLowerCase())) {
      rowErrors.push(`foodCode already exists: ${foodCode}`);
    }

    if (rowErrors.length) {
      for (const message of rowErrors) {
        errors.push({ row: rowNum, message, code: 'VALIDATION' });
      }
      return;
    }

    validRows.push({
      importType: 'reference_food',
      foodCode,
      foodName,
      foodGroupId: foodGroupId || null,
      aliases: aliases
        ? aliases.split(/[|;,]/).map((a) => a.trim()).filter(Boolean)
        : [],
      source,
      notes,
      sourceRow: rowNum,
    });
  });

  return { validRows, errors };
}

/**
 * Export rows to CSV and download via file-saver.
 * @param {object[]} rows
 * @param {string} [filename='export.csv']
 */
export function exportToCSV(rows, filename = 'export.csv') {
  const csv = Papa.unparse(rows || []);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  saveAs(blob, filename);
  return blob;
}

/**
 * Export rows to XLSX and download via file-saver.
 * @param {object[]} rows
 * @param {string} [filename='export.xlsx']
 * @param {string} [sheetName='Sheet1']
 */
export function exportToXLSX(rows, filename = 'export.xlsx', sheetName = 'Sheet1') {
  const worksheet = XLSX.utils.json_to_sheet(rows || []);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const arrayBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  saveAs(blob, filename);
  return blob;
}

/**
 * Multi-sheet XLSX download for combined / joinable BRD exports.
 * @param {{ name: string, rows: object[] }[]} sheets
 * @param {string} [filename='export.xlsx']
 */
export function exportToXLSXMultiSheet(sheets, filename = 'export.xlsx') {
  const workbook = XLSX.utils.book_new();
  for (const sheet of sheets || []) {
    const name = String(sheet.name || 'Sheet').slice(0, 31);
    const worksheet = XLSX.utils.json_to_sheet(sheet.rows || []);
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  }
  const arrayBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  saveAs(blob, filename);
  return blob;
}

/**
 * Export any JSON-serializable value and download.
 * @param {unknown} data
 * @param {string} [filename='export.json']
 */
export function exportToJSON(data, filename = 'export.json') {
  const text = JSON.stringify(data, null, 2);
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  saveAs(blob, filename);
  return blob;
}

/**
 * Download a sample import template (CSV) for the selected BRD import type.
 * @param {string} [importType='dietary_recall']
 */
export function getSampleImportTemplate(importType = 'dietary_recall') {
  let headers = SAMPLE_HEADERS;
  let sampleRows = [];
  let filename = 'dietary_recall_import_template_DEMO.csv';

  if (importType === 'dietary_recall') {
    sampleRows = [
      {
        projectId: 'PRJ-NUT-001',
        participantId: 'P-001',
        recallDate: '2026-09-10',
        meal: 'Breakfast',
        foodCode: 'CEREAL-CHAPATI',
        foodName: 'Chapati (prepared)',
        quantity: 2,
        unitId: 'piece_medium',
        grams: '',
        notes: '2 medium pieces',
      },
      {
        projectId: 'PRJ-NUT-001',
        participantId: 'P-001',
        recallDate: '2026-09-10',
        meal: 'Lunch',
        foodCode: 'CEREAL-RICE-RAW',
        foodName: 'Rice, raw',
        quantity: 120,
        unitId: 'g',
        grams: 120,
        notes: '',
      },
      {
        projectId: '',
        participantId: 'P-IND-001',
        recallDate: '2026-09-11',
        meal: 'Full day',
        foodCode: 'FRUIT-BANANA',
        foodName: 'Banana, ripe',
        quantity: 1,
        unitId: 'piece_medium',
        grams: '',
        notes: 'Optional project example',
      },
    ];
  } else if (importType === 'reference_food') {
    headers = REFERENCE_FOOD_HEADERS;
    filename = 'reference_food_import_template_DEMO.csv';
    sampleRows = [
      {
        foodCode: 'DEMO-NEW-VEG-01',
        foodName: 'Demo leafy green (imported)',
        foodGroupId: 'FG-VEG',
        aliases: 'saag|greens',
        source: 'Field collection',
        notes: 'Pending approval',
      },
    ];
  } else {
    headers = COMPOSITION_HEADERS;
    filename = `${importType}_import_template_DEMO.csv`;
    sampleRows = [
      {
        recordId: importType === 'recipe' ? 'RCP-DEMO-01' : importType === 'basket' ? 'BKT-DEMO-01' : 'LIST-DEMO-01',
        recordName: importType === 'recipe' ? 'Demo khichdi' : importType === 'basket' ? 'Demo PDS basket' : 'Demo FFQ list',
        projectId: 'PRJ-NUT-001',
        foodCode: 'CEREAL-RICE-RAW',
        foodName: 'Rice, raw',
        quantity: 100,
        unitId: 'g',
        grams: 100,
        notes: '',
      },
      {
        recordId: importType === 'recipe' ? 'RCP-DEMO-01' : importType === 'basket' ? 'BKT-DEMO-01' : 'LIST-DEMO-01',
        recordName: importType === 'recipe' ? 'Demo khichdi' : importType === 'basket' ? 'Demo PDS basket' : 'Demo FFQ list',
        projectId: 'PRJ-NUT-001',
        foodCode: 'PULSE-MOONG',
        foodName: 'Moong dal',
        quantity: 1,
        unitId: 'cup',
        grams: '',
        notes: '',
      },
    ];
  }

  const csv = Papa.unparse({
    fields: headers,
    data: sampleRows.map((r) => headers.map((h) => r[h] ?? '')),
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  saveAs(blob, filename);
  return { headers, rows: sampleRows, blob };
}

export { SAMPLE_HEADERS, REQUIRED_RECALL_FIELDS, COMPOSITION_HEADERS, REFERENCE_FOOD_HEADERS };
