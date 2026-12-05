import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import fileSaver from 'file-saver';

const saveAs = fileSaver?.saveAs || fileSaver;

const REQUIRED_RECALL_FIELDS = [
  'projectId',
  'participantId',
  'recallDate',
  'meal',
  'grams',
];

const SAMPLE_HEADERS = [
  'projectId',
  'participantId',
  'recallDate',
  'meal',
  'foodCode',
  'foodName',
  'grams',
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

/**
 * Validate dietary recall import rows.
 * Requires projectId, participantId, recallDate, meal, foodCode OR foodName, grams.
 *
 * @param {object[]} rows
 * @param {{ foods?: Array<{ code: string, name: string, foodId: string }>, projects?: Array<{ id: string }>, participants?: Array<{ participantId: string, projectId: string }> }} [context]
 * @returns {{ validRows: object[], errors: object[] }}
 */
export function validateImportRows(rows, context = {}) {
  const validRows = [];
  const errors = [];
  const foods = context.foods || [];
  const projects = context.projects || [];
  const participants = context.participants || [];

  const foodByCode = new Map(foods.map((f) => [String(f.code).toLowerCase(), f]));
  const foodByName = new Map(foods.map((f) => [String(f.name).toLowerCase(), f]));
  const projectIds = new Set(projects.map((p) => p.id));
  const participantById = new Map(participants.map((p) => [p.participantId, p]));

  (rows || []).forEach((raw, index) => {
    const rowNum = index + 2; // header is row 1
    const rowErrors = [];

    const projectId = normalizeKey(raw, 'projectId', 'project_id', 'ProjectId');
    const participantId = normalizeKey(raw, 'participantId', 'participant_id', 'ParticipantId');
    const recallDate = normalizeKey(raw, 'recallDate', 'date', 'recall_date', 'Date');
    const meal = normalizeKey(raw, 'meal', 'Meal');
    const foodCode = normalizeKey(raw, 'foodCode', 'food_code', 'code', 'FoodCode');
    const foodName = normalizeKey(raw, 'foodName', 'food_name', 'name', 'FoodName');
    const gramsRaw = normalizeKey(raw, 'grams', 'amount_g', 'Grams');
    const notes = normalizeKey(raw, 'notes', 'Notes') || null;

    for (const field of REQUIRED_RECALL_FIELDS) {
      const value = { projectId, participantId, recallDate, meal, grams: gramsRaw }[field];
      if (!value) {
        rowErrors.push(`Missing required field: ${field}`);
      }
    }

    if (!foodCode && !foodName) {
      rowErrors.push('Missing foodCode/name — provide foodCode or foodName');
    }

    const grams = Number(gramsRaw);
    if (gramsRaw && (Number.isNaN(grams) || grams <= 0)) {
      rowErrors.push('grams must be a positive number');
    }

    if (recallDate && Number.isNaN(Date.parse(recallDate))) {
      rowErrors.push('recallDate is not a valid date');
    }

    const allowedMeals = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
    if (meal && !allowedMeals.includes(meal)) {
      rowErrors.push(`meal must be one of: ${allowedMeals.join(', ')}`);
    }

    if (projects.length && projectId && !projectIds.has(projectId)) {
      rowErrors.push(`Unknown projectId: ${projectId}`);
    }

    if (participants.length && participantId) {
      const participant = participantById.get(participantId);
      if (!participant) {
        rowErrors.push(`Unknown participantId: ${participantId}`);
      } else if (projectId && participant.projectId !== projectId) {
        rowErrors.push(`participantId ${participantId} does not belong to project ${projectId}`);
      }
    }

    let food = null;
    if (foodCode) food = foodByCode.get(foodCode.toLowerCase()) || null;
    if (!food && foodName) food = foodByName.get(foodName.toLowerCase()) || null;
    if (foods.length && (foodCode || foodName) && !food) {
      rowErrors.push(`Food not found for code/name: ${foodCode || foodName}`);
    }

    if (rowErrors.length) {
      for (const message of rowErrors) {
        errors.push({ row: rowNum, message, code: 'VALIDATION' });
      }
      return;
    }

    validRows.push({
      projectId,
      participantId,
      recallDate,
      meal,
      foodCode: food?.code || foodCode || null,
      foodName: food?.name || foodName || null,
      foodId: food?.foodId || null,
      grams,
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
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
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
 * Download a sample dietary-recall import template (CSV).
 */
export function getSampleImportTemplate() {
  const sampleRows = [
    {
      projectId: 'PRJ-NUT-001',
      participantId: 'P-001',
      recallDate: '2026-09-10',
      meal: 'Breakfast',
      foodCode: 'CEREAL-CHAPATI',
      foodName: 'Chapati (prepared)',
      grams: 80,
      notes: '2 pieces',
    },
    {
      projectId: 'PRJ-NUT-001',
      participantId: 'P-001',
      recallDate: '2026-09-10',
      meal: 'Lunch',
      foodCode: 'CEREAL-RICE-RAW',
      foodName: 'Rice, raw',
      grams: 120,
      notes: '',
    },
    {
      projectId: 'PRJ-NUT-001',
      participantId: 'P-001',
      recallDate: '2026-09-10',
      meal: 'Snack',
      foodCode: 'FRUIT-BANANA',
      foodName: 'Banana, ripe',
      grams: 100,
      notes: '',
    },
  ];

  const csv = Papa.unparse({
    fields: SAMPLE_HEADERS,
    data: sampleRows.map((r) => SAMPLE_HEADERS.map((h) => r[h] ?? '')),
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  saveAs(blob, 'dietary_recall_import_template_DEMO.csv');
  return { headers: SAMPLE_HEADERS, rows: sampleRows, blob };
}

export { SAMPLE_HEADERS, REQUIRED_RECALL_FIELDS };
