/**
 * DEMO / PROTOTYPE seed data for the Nutrient Calculator.
 *
 * IMPORTANT DISCLAIMER:
 * All nutrient values, RDAs, and food composition figures in this file are
 * ILLUSTRATIVE DEMO DATA only. They are NOT verified IFCT 2017 values and must
 * NEVER be treated as authoritative laboratory or published food-composition
 * reference data. Labels such as "IFCT 2017" indicate a fictional
 * prototype source tag for UI demos.
 */

const DEMO_PASSWORD = 'demo123';
const SOURCE_IFCT = 'IFCT 2017';
const SOURCE_INDIGENOUS = 'Indigenous Food DB';
const SOURCE_INHOUSE = 'In-house';
const SOURCE_VERSION = '2026.10';

/**
 * Build a nutrient cell.
 * @param {number|null|undefined} value
 * @param {'measured'|'zero'|'missing'|'na'|'estimated'} [status]
 */
function nut(value, status) {
  if (status === 'na') {
    return { value: null, missing: false, status: 'na' };
  }
  if (value === null || value === undefined || status === 'missing') {
    return { value: null, missing: true, status: 'missing' };
  }
  if (status === 'estimated') {
    return { value, missing: false, status: 'estimated' };
  }
  if (Number(value) === 0) {
    return { value: 0, missing: false, status: 'zero' };
  }
  return { value, missing: false, status: status || 'measured' };
}

/**
 * Build a full nutrient map for a food (per 100 g edible portion).
 * Pass null for intentionally missing nutrients.
 */
function nutrientsOf(map) {
  const codes = [
    'ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG',
    'CA', 'FE', 'ZN', 'MG', 'P', 'NA', 'K',
    'VITC', 'THIA', 'RIBF', 'NIA', 'VITB6A', 'FOL', 'VITB12',
    'VITA', 'VITD', 'VITE', 'VITK1',
    'CARTB', 'CRYPX', 'LUTN',
  ];
  const out = {};
  for (const code of codes) {
    if (!Object.prototype.hasOwnProperty.call(map, code)) {
      out[code] = nut(null);
      continue;
    }
    const raw = map[code];
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && ('status' in raw || 'value' in raw)) {
      out[code] = nut(raw.value, raw.status);
    } else {
      out[code] = nut(raw);
    }
  }
  return out;
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/* -------------------------------------------------------------------------- */
/* USERS                                                                      */
/* -------------------------------------------------------------------------- */

const USERS = [
  {
    id: 'usr-admin-001',
    email: 'admin@nutrient.demo',
    password: DEMO_PASSWORD,
    name: 'System Administrator',
    role: 'admin',
    status: 'active',
    createdAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 'usr-researcher-001',
    email: 'researcher@nutrient.demo',
    password: DEMO_PASSWORD,
    name: 'Priya Sharma',
    role: 'researcher',
    status: 'active',
    createdAt: '2026-01-12T09:30:00.000Z',
  },
  {
    id: 'usr-operator-001',
    email: 'operator@nutrient.demo',
    password: DEMO_PASSWORD,
    name: 'Ravi Kumar',
    role: 'operator',
    status: 'active',
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'usr-researcher-002',
    email: 'anjali@nutrient.demo',
    password: DEMO_PASSWORD,
    name: 'Anjali Mehta',
    role: 'researcher',
    status: 'active',
    createdAt: '2026-02-01T11:00:00.000Z',
  },
  {
    id: 'usr-operator-002',
    email: 'suresh@nutrient.demo',
    password: DEMO_PASSWORD,
    name: 'Suresh Patel',
    role: 'operator',
    status: 'active',
    createdAt: '2026-02-10T14:20:00.000Z',
  },
];

/* -------------------------------------------------------------------------- */
/* NUTRIENTS (DietCal-style)                                                  */
/* -------------------------------------------------------------------------- */

const NUTRIENTS = [
  { code: 'ENERC', name: 'Energy', shortName: 'Energy', unit: 'kilocalorie', unitShort: 'kcal', category: 'energy', sortOrder: 1 },
  { code: 'PROTCNT', name: 'Protein', shortName: 'Protein', unit: 'gram', unitShort: 'g', category: 'macro', sortOrder: 2 },
  { code: 'FAT', name: 'Total fat', shortName: 'Fat', unit: 'gram', unitShort: 'g', category: 'macro', sortOrder: 3 },
  { code: 'CHOCDF', name: 'Carbohydrate', shortName: 'CHO', unit: 'gram', unitShort: 'g', category: 'macro', sortOrder: 4 },
  { code: 'FIBTG', name: 'Total dietary fibre', shortName: 'Fibre', unit: 'gram', unitShort: 'g', category: 'macro', sortOrder: 5 },
  { code: 'CA', name: 'Calcium', shortName: 'Ca', unit: 'milligram', unitShort: 'mg', category: 'mineral', sortOrder: 10 },
  { code: 'FE', name: 'Iron', shortName: 'Fe', unit: 'milligram', unitShort: 'mg', category: 'mineral', sortOrder: 11 },
  { code: 'ZN', name: 'Zinc', shortName: 'Zn', unit: 'milligram', unitShort: 'mg', category: 'mineral', sortOrder: 12 },
  { code: 'MG', name: 'Magnesium', shortName: 'Mg', unit: 'milligram', unitShort: 'mg', category: 'mineral', sortOrder: 13 },
  { code: 'P', name: 'Phosphorus', shortName: 'P', unit: 'milligram', unitShort: 'mg', category: 'mineral', sortOrder: 14 },
  { code: 'NA', name: 'Sodium', shortName: 'Na', unit: 'milligram', unitShort: 'mg', category: 'mineral', sortOrder: 15 },
  { code: 'K', name: 'Potassium', shortName: 'K', unit: 'milligram', unitShort: 'mg', category: 'mineral', sortOrder: 16 },
  { code: 'VITC', name: 'Vitamin C', shortName: 'Vit C', unit: 'milligram', unitShort: 'mg', category: 'vitamin', sortOrder: 20 },
  { code: 'THIA', name: 'Thiamine (B1)', shortName: 'B1', unit: 'milligram', unitShort: 'mg', category: 'vitamin', sortOrder: 21 },
  { code: 'RIBF', name: 'Riboflavin (B2)', shortName: 'B2', unit: 'milligram', unitShort: 'mg', category: 'vitamin', sortOrder: 22 },
  { code: 'NIA', name: 'Niacin (B3)', shortName: 'B3', unit: 'milligram', unitShort: 'mg', category: 'vitamin', sortOrder: 23 },
  { code: 'VITB6A', name: 'Vitamin B6', shortName: 'B6', unit: 'milligram', unitShort: 'mg', category: 'vitamin', sortOrder: 24 },
  { code: 'FOL', name: 'Folate', shortName: 'Folate', unit: 'microgram', unitShort: 'µg', category: 'vitamin', sortOrder: 25 },
  { code: 'VITB12', name: 'Vitamin B12', shortName: 'B12', unit: 'microgram', unitShort: 'µg', category: 'vitamin', sortOrder: 26 },
  { code: 'VITA', name: 'Vitamin A (RE)', shortName: 'Vit A', unit: 'microgram', unitShort: 'µg', category: 'vitamin', sortOrder: 27 },
  { code: 'VITD', name: 'Vitamin D', shortName: 'Vit D', unit: 'microgram', unitShort: 'µg', category: 'vitamin', sortOrder: 28 },
  { code: 'VITE', name: 'Vitamin E', shortName: 'Vit E', unit: 'milligram', unitShort: 'mg', category: 'vitamin', sortOrder: 29 },
  { code: 'VITK1', name: 'Vitamin K1', shortName: 'Vit K', unit: 'microgram', unitShort: 'µg', category: 'vitamin', sortOrder: 30 },
  { code: 'CARTB', name: 'β-Carotene', shortName: 'β-Car', unit: 'microgram', unitShort: 'µg', category: 'other', sortOrder: 40 },
  { code: 'CRYPX', name: 'β-Cryptoxanthin', shortName: 'Crypto', unit: 'microgram', unitShort: 'µg', category: 'other', sortOrder: 41 },
  { code: 'LUTN', name: 'Lutein', shortName: 'Lutein', unit: 'microgram', unitShort: 'µg', category: 'other', sortOrder: 42 },
];

/* -------------------------------------------------------------------------- */
/* FOOD GROUPS                                                                */
/* -------------------------------------------------------------------------- */

const FOOD_GROUPS = [
  { id: 'fg-cereals', code: 'cereals', name: 'Cereals & millets', description: 'Rice, wheat, millets and cereal preparations', diversityMinGrams: 25 },
  { id: 'fg-pulses', code: 'pulses', name: 'Pulses & legumes', description: 'Dals, grams and legumes', diversityMinGrams: 25 },
  { id: 'fg-glv', code: 'green_leafy_vegetables', name: 'Green leafy vegetables', description: 'Leafy greens', diversityMinGrams: 25 },
  { id: 'fg-oveg', code: 'other_vegetables', name: 'Other vegetables', description: 'Non-leafy vegetables', diversityMinGrams: 25 },
  { id: 'fg-fruits', code: 'fruits', name: 'Fruits', description: 'Fresh and dried fruits', diversityMinGrams: 25 },
  { id: 'fg-milk', code: 'milk_products', name: 'Milk & milk products', description: 'Milk, curd and dairy', diversityMinGrams: 50 },
  { id: 'fg-egg', code: 'egg', name: 'Egg', description: 'Hen egg and egg products', diversityMinGrams: 25 },
  { id: 'fg-flesh', code: 'flesh_foods', name: 'Flesh foods', description: 'Meat, poultry and fish', diversityMinGrams: 25 },
  { id: 'fg-fats', code: 'fats_oils', name: 'Fats & oils', description: 'Cooking fats and oils', diversityMinGrams: 5 },
  { id: 'fg-sugars', code: 'sugars', name: 'Sugars & sweets', description: 'Sugar and sweet preparations', diversityMinGrams: 5 },
  { id: 'fg-nuts', code: 'nuts_oilseeds', name: 'Nuts & oilseeds', description: 'Nuts and oilseeds', diversityMinGrams: 10 },
  { id: 'fg-misc', code: 'miscellaneous', name: 'Miscellaneous', description: 'Beverages and other items', diversityMinGrams: 10 },
];

/* -------------------------------------------------------------------------- */
/* REFERENCE FOODS (DEMO values per 100 g)                                    */
/* -------------------------------------------------------------------------- */

const REFERENCE_FOODS = [
  {
    foodId: 'food-rice-raw',
    code: 'CEREAL-RICE-RAW',
    name: 'Rice, raw',
    aliases: ['raw rice', 'chawal', 'arwa chawal'],
    foodGroupId: 'fg-cereals',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 356, PROTCNT: 7.9, FAT: 0.5, CHOCDF: 78.2, FIBTG: 2.8,
      CA: 8, FE: 0.7, ZN: 1.3, MG: 28, P: 115, NA: 2, K: 110,
      VITC: 0, THIA: 0.05, RIBF: 0.05, NIA: 1.7, VITB6A: 0.12, FOL: 9, VITB12: 0,
      VITA: 0, VITD: 0, VITE: 0.1, VITK1: 0.1, CARTB: 0, CRYPX: 0, LUTN: 0,
    }),
  },
  {
    foodId: 'food-wheat-flour',
    code: 'CEREAL-WHEAT-ATTA',
    name: 'Wheat flour (atta)',
    aliases: ['atta', 'whole wheat flour', 'gehun ka atta'],
    foodGroupId: 'fg-cereals',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 348, PROTCNT: 10.6, FAT: 1.5, CHOCDF: 71.2, FIBTG: 11.2,
      CA: 32, FE: 3.9, ZN: 2.4, MG: 103, P: 290, NA: 3, K: 290,
      VITC: 0, THIA: 0.35, RIBF: 0.12, NIA: 4.2, VITB6A: 0.28, FOL: 36, VITB12: 0,
      VITA: 0, VITD: 0, VITE: 0.8, VITK1: 1.5, CARTB: 0, CRYPX: 0, LUTN: 80,
    }),
  },
  {
    foodId: 'food-chapati',
    code: 'CEREAL-CHAPATI',
    name: 'Chapati (prepared)',
    aliases: ['roti', 'phulka'],
    foodGroupId: 'fg-cereals',
    source: SOURCE_INHOUSE,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 297, PROTCNT: 8.5, FAT: 3.2, CHOCDF: 56.8, FIBTG: 8.0,
      CA: 28, FE: 2.8, ZN: 1.8, MG: 75, P: 210, NA: 180, K: 220,
      VITC: 0, THIA: 0.22, RIBF: 0.08, NIA: 2.8, VITB6A: 0.18, FOL: 24, VITB12: 0,
      VITA: 2, VITD: 0, VITE: 0.6, VITK1: 1.2, CARTB: 8, CRYPX: 0, LUTN: 40,
    }),
  },
  {
    foodId: 'food-toor-dal',
    code: 'PULSE-TOOR',
    name: 'Toor dal (arhar), raw',
    aliases: ['arhar dal', 'pigeon pea', 'tur dal'],
    foodGroupId: 'fg-pulses',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 335, PROTCNT: 21.7, FAT: 1.5, CHOCDF: 57.6, FIBTG: 15.5,
      CA: 73, FE: 2.7, ZN: 2.3, MG: 110, P: 290, NA: 15, K: 1200,
      VITC: 0, THIA: 0.45, RIBF: 0.15, NIA: 2.4, VITB6A: 0.3, FOL: 140, VITB12: 0,
      VITA: 15, VITD: 0, VITE: 0.3, VITK1: 8, CARTB: 70, CRYPX: 0, LUTN: 120,
    }),
  },
  {
    foodId: 'food-green-gram',
    code: 'PULSE-MOONG',
    name: 'Green gram (moong), whole',
    aliases: ['moong dal', 'mung bean'],
    foodGroupId: 'fg-pulses',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 329, PROTCNT: 23.9, FAT: 1.2, CHOCDF: 56.2, FIBTG: 16.3,
      CA: 94, FE: 4.0, ZN: 2.7, MG: 140, P: 320, NA: 12, K: 1150,
      VITC: 4, THIA: 0.47, RIBF: 0.22, NIA: 2.3, VITB6A: 0.35, FOL: 180, VITB12: 0,
      VITA: 30, VITD: 0, VITE: 0.5, VITK1: 12, CARTB: 150, CRYPX: 0, LUTN: 200,
    }),
  },
  {
    foodId: 'food-potato',
    code: 'VEG-POTATO',
    name: 'Potato, raw',
    aliases: ['aloo'],
    foodGroupId: 'fg-oveg',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 69, PROTCNT: 1.6, FAT: 0.1, CHOCDF: 15.9, FIBTG: 1.7,
      CA: 8, FE: 0.4, ZN: 0.3, MG: 20, P: 40, NA: 5, K: 380,
      VITC: 17, THIA: 0.08, RIBF: 0.03, NIA: 1.1, VITB6A: 0.25, FOL: 18, VITB12: 0,
      VITA: 1, VITD: 0, VITE: 0.05, VITK1: 1.5, CARTB: 5, CRYPX: 0, LUTN: 10,
    }),
  },
  {
    foodId: 'food-tomato',
    code: 'VEG-TOMATO',
    name: 'Tomato, ripe',
    aliases: ['tamatar'],
    foodGroupId: 'fg-oveg',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 19, PROTCNT: 0.9, FAT: 0.2, CHOCDF: 3.6, FIBTG: 1.2,
      CA: 10, FE: 0.4, ZN: 0.2, MG: 10, P: 25, NA: 4, K: 230,
      VITC: 21, THIA: 0.05, RIBF: 0.04, NIA: 0.6, VITB6A: 0.08, FOL: 15, VITB12: 0,
      VITA: 45, VITD: 0, VITE: 0.5, VITK1: 7, CARTB: 450, CRYPX: 20, LUTN: 80,
    }),
  },
  {
    foodId: 'food-onion',
    code: 'VEG-ONION',
    name: 'Onion, raw',
    aliases: ['pyaz'],
    foodGroupId: 'fg-oveg',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 40, PROTCNT: 1.2, FAT: 0.1, CHOCDF: 8.9, FIBTG: 1.6,
      CA: 25, FE: 0.4, ZN: 0.2, MG: 12, P: 35, NA: 4, K: 150,
      VITC: 8, THIA: 0.04, RIBF: 0.02, NIA: 0.3, VITB6A: 0.12, FOL: 19, VITB12: 0,
      VITA: 1, VITD: 0, VITE: 0.02, VITK1: 0.4, CARTB: 2, CRYPX: 0, LUTN: 5,
    }),
  },
  {
    foodId: 'food-carrot',
    code: 'VEG-CARROT',
    name: 'Carrot, raw',
    aliases: ['gajar'],
    foodGroupId: 'fg-oveg',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 37, PROTCNT: 0.8, FAT: 0.2, CHOCDF: 7.8, FIBTG: 2.8,
      CA: 33, FE: 0.4, ZN: 0.3, MG: 14, P: 30, NA: 50, K: 280,
      VITC: 6, THIA: 0.05, RIBF: 0.04, NIA: 0.6, VITB6A: 0.12, FOL: 19, VITB12: 0,
      VITA: 700, VITD: 0, VITE: 0.5, VITK1: 10, CARTB: 6500, CRYPX: 150, LUTN: 250,
    }),
  },
  {
    foodId: 'food-spinach',
    code: 'GLV-SPINACH',
    name: 'Spinach, raw',
    aliases: ['palak'],
    foodGroupId: 'fg-glv',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 24, PROTCNT: 2.6, FAT: 0.4, CHOCDF: 2.5, FIBTG: 2.4,
      CA: 85, FE: 2.8, ZN: 0.5, MG: 70, P: 45, NA: 70, K: 480,
      VITC: 28, THIA: 0.08, RIBF: 0.18, NIA: 0.7, VITB6A: 0.2, FOL: 140, VITB12: 0,
      VITA: 450, VITD: 0, VITE: 1.8, VITK1: 380, CARTB: 4200, CRYPX: 40, LUTN: 9500,
    }),
  },
  {
    foodId: 'food-milk-buffalo',
    code: 'MILK-BUFFALO',
    name: 'Milk, buffalo',
    aliases: ['buffalo milk', 'bhains ka doodh'],
    foodGroupId: 'fg-milk',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 107, PROTCNT: 3.8, FAT: 7.0, CHOCDF: 5.0, FIBTG: 0,
      CA: 180, FE: 0.1, ZN: 0.4, MG: 15, P: 120, NA: 45, K: 140,
      VITC: 1, THIA: 0.04, RIBF: 0.15, NIA: 0.1, VITB6A: 0.04, FOL: 6, VITB12: 0.4,
      VITA: 55, VITD: 0.2, VITE: 0.2, VITK1: 0.3, CARTB: 20, CRYPX: 0, LUTN: 0,
    }),
  },
  {
    foodId: 'food-curd',
    code: 'MILK-CURD',
    name: 'Curd (dahi)',
    aliases: ['yogurt', 'dahi'],
    foodGroupId: 'fg-milk',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 62, PROTCNT: 3.2, FAT: 3.3, CHOCDF: 4.5, FIBTG: 0,
      CA: 140, FE: 0.1, ZN: 0.4, MG: 12, P: 95, NA: 40, K: 130,
      VITC: 0.5, THIA: 0.03, RIBF: 0.14, NIA: 0.1, VITB6A: 0.04, FOL: 8, VITB12: 0.35,
      VITA: 28, VITD: 0.1, VITE: 0.1, VITK1: 0.2, CARTB: 10, CRYPX: 0, LUTN: 0,
    }),
  },
  {
    foodId: 'food-egg-hen',
    code: 'EGG-HEN',
    name: 'Egg, hen (whole)',
    aliases: ['chicken egg', 'anda'],
    foodGroupId: 'fg-egg',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 148, PROTCNT: 12.6, FAT: 10.6, CHOCDF: 0.7, FIBTG: 0,
      CA: 50, FE: 1.8, ZN: 1.2, MG: 12, P: 180, NA: 130, K: 130,
      VITC: 0, THIA: 0.08, RIBF: 0.35, NIA: 0.1, VITB6A: 0.12, FOL: 45, VITB12: 1.1,
      VITA: 160, VITD: 1.5, VITE: 1.0, VITK1: 0.3, CARTB: 10, CRYPX: 5, LUTN: 250,
    }),
  },
  {
    foodId: 'food-chicken',
    code: 'FLESH-CHICKEN',
    name: 'Chicken, meat',
    aliases: ['murgh', 'broiler chicken'],
    foodGroupId: 'fg-flesh',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 167, PROTCNT: 22.0, FAT: 8.5, CHOCDF: 0, FIBTG: 0,
      CA: 12, FE: 1.0, ZN: 1.5, MG: 22, P: 190, NA: 70, K: 250,
      VITC: 0, THIA: 0.08, RIBF: 0.15, NIA: 7.5, VITB6A: 0.4, FOL: 8, VITB12: 0.4,
      VITA: 20, VITD: 0.2, VITE: 0.3, VITK1: 1.5,
      // Flesh foods: carotenoids not applicable in this DEMO catalogue
      CARTB: { value: null, status: 'na' },
      CRYPX: { value: null, status: 'na' },
      LUTN: { value: null, status: 'na' },
    }),
  },
  {
    foodId: 'food-banana',
    code: 'FRUIT-BANANA',
    name: 'Banana, ripe',
    aliases: ['kela'],
    foodGroupId: 'fg-fruits',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 110, PROTCNT: 1.1, FAT: 0.3, CHOCDF: 26.0, FIBTG: 2.0,
      CA: 6, FE: 0.4, ZN: 0.2, MG: 30, P: 25, NA: 1, K: 360,
      VITC: 9, THIA: 0.04, RIBF: 0.05, NIA: 0.5, VITB6A: 0.35, FOL: 20, VITB12: 0,
      VITA: 8, VITD: 0, VITE: 0.2, VITK1: 0.5, CARTB: 40, CRYPX: 0, LUTN: 30,
    }),
  },
  {
    foodId: 'food-apple',
    code: 'FRUIT-APPLE',
    name: 'Apple',
    aliases: ['seb'],
    foodGroupId: 'fg-fruits',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 58, PROTCNT: 0.3, FAT: 0.2, CHOCDF: 14.0, FIBTG: 2.2,
      CA: 6, FE: 0.2, ZN: 0.1, MG: 5, P: 12, NA: 1, K: 110,
      VITC: 5, THIA: 0.02, RIBF: 0.02, NIA: 0.1, VITB6A: 0.04, FOL: 3, VITB12: 0,
      VITA: 3, VITD: 0, VITE: 0.2, VITK1: 2, CARTB: 25, CRYPX: 5, LUTN: 30,
    }),
  },
  {
    foodId: 'food-mustard-oil',
    code: 'FAT-MUSTARD-OIL',
    name: 'Mustard oil',
    aliases: ['sarson ka tel'],
    foodGroupId: 'fg-fats',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 884, PROTCNT: 0, FAT: 100, CHOCDF: 0, FIBTG: 0,
      CA: 0, FE: 0, ZN: 0, MG: 0, P: 0, NA: 0, K: 0,
      VITC: 0, THIA: 0, RIBF: 0, NIA: 0, VITB6A: 0, FOL: 0, VITB12: 0,
      VITA: 0, VITD: 0, VITE: 18, VITK1: 5, CARTB: 0, CRYPX: 0, LUTN: 0,
    }),
  },
  {
    foodId: 'food-sugar',
    code: 'SUGAR-WHITE',
    name: 'Sugar, refined',
    aliases: ['chini', 'white sugar'],
    foodGroupId: 'fg-sugars',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 398, PROTCNT: 0, FAT: 0, CHOCDF: 99.5, FIBTG: 0,
      CA: 1, FE: 0.1, ZN: 0, MG: 0, P: 0, NA: 1, K: 2,
      VITC: 0, THIA: 0, RIBF: 0, NIA: 0, VITB6A: 0, FOL: 0, VITB12: 0,
      VITA: 0, VITD: 0, VITE: 0, VITK1: 0, CARTB: 0, CRYPX: 0, LUTN: 0,
    }),
  },
  {
    foodId: 'food-groundnut',
    code: 'NUT-GROUNDNUT',
    name: 'Groundnut (peanut)',
    aliases: ['moongphali', 'peanut'],
    foodGroupId: 'fg-nuts',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 567, PROTCNT: 25.3, FAT: 49.0, CHOCDF: 16.1, FIBTG: 8.5,
      CA: 60, FE: 2.5, ZN: 3.2, MG: 170, P: 350, NA: 18, K: 680,
      VITC: 0, THIA: 0.6, RIBF: 0.1, NIA: 12.0, VITB6A: 0.35, FOL: 110, VITB12: 0,
      VITA: 0, VITD: 0, VITE: 8.0, VITK1: 0.5, CARTB: 0, CRYPX: 0, LUTN: 0,
    }),
  },
  {
    foodId: 'food-tea',
    code: 'MISC-TEA',
    name: 'Tea, infusion',
    aliases: ['chai', 'tea liquor'],
    foodGroupId: 'fg-misc',
    source: SOURCE_INHOUSE,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    // Several micronutrients intentionally missing for incomplete-total demos
    nutrients: nutrientsOf({
      ENERC: 1, PROTCNT: 0, FAT: 0, CHOCDF: 0.2, FIBTG: 0,
      CA: 2, FE: 0.02, ZN: null, MG: 2, P: 1, NA: 2, K: 20,
      VITC: 0, THIA: null, RIBF: null, NIA: null, VITB6A: null, FOL: null, VITB12: 0,
      VITA: 0, VITD: 0, VITE: null, VITK1: null, CARTB: 0, CRYPX: null, LUTN: null,
    }),
  },
  {
    foodId: 'food-ragi',
    code: 'CEREAL-RAGI',
    name: 'Finger millet (ragi)',
    aliases: ['nachni', 'madua'],
    foodGroupId: 'fg-cereals',
    source: SOURCE_INDIGENOUS,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 320, PROTCNT: 7.2, FAT: 1.9, CHOCDF: 66.8, FIBTG: 11.5,
      CA: 344, FE: 3.9, ZN: 2.2, MG: 130, P: 250, NA: 4, K: 410,
      VITC: 0, THIA: 0.3, RIBF: 0.15, NIA: 1.4, VITB6A: 0.2, FOL: 25, VITB12: 0,
      VITA: 5, VITD: 0, VITE: 0.4, VITK1: 1, CARTB: 20, CRYPX: 0, LUTN: 50,
    }),
  },
  {
    foodId: 'food-mango',
    code: 'FRUIT-MANGO',
    name: 'Mango, ripe',
    aliases: ['aam'],
    foodGroupId: 'fg-fruits',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 60, PROTCNT: 0.6, FAT: 0.3, CHOCDF: 14.0, FIBTG: 1.8,
      CA: 12, FE: 0.3, ZN: 0.1, MG: 12, P: 14, NA: 2, K: 160,
      VITC: 28, THIA: 0.04, RIBF: 0.05, NIA: 0.5, VITB6A: 0.12, FOL: 35, VITB12: 0,
      VITA: 180, VITD: 0, VITE: 0.9, VITK1: 4, CARTB: 1800, CRYPX: 80, LUTN: 100,
    }),
  },
  {
    foodId: 'food-bengal-gram',
    code: 'PULSE-CHANA',
    name: 'Bengal gram (chana), whole',
    aliases: ['chana', 'chickpea'],
    foodGroupId: 'fg-pulses',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 320, PROTCNT: 18.8, FAT: 5.3, CHOCDF: 53.0, FIBTG: 17.0,
      CA: 75, FE: 4.6, ZN: 2.8, MG: 120, P: 280, NA: 20, K: 900,
      VITC: 2, THIA: 0.35, RIBF: 0.15, NIA: 2.0, VITB6A: 0.3, FOL: 170, VITB12: 0,
      VITA: 20, VITD: 0, VITE: 0.8, VITK1: 9, CARTB: 100, CRYPX: 0, LUTN: 180,
    }),
  },
  {
    foodId: 'food-ghee',
    code: 'FAT-GHEE',
    name: 'Ghee (clarified butter)',
    aliases: ['desi ghee'],
    foodGroupId: 'fg-fats',
    source: SOURCE_IFCT,
    sourceVersion: SOURCE_VERSION,
    status: 'approved',
    nutrients: nutrientsOf({
      ENERC: 897, PROTCNT: 0.2, FAT: 99.5, CHOCDF: 0, FIBTG: 0,
      CA: 4, FE: 0, ZN: 0, MG: 0, P: 2, NA: 2, K: 5,
      VITC: 0, THIA: 0, RIBF: 0, NIA: 0, VITB6A: 0, FOL: 0, VITB12: 0,
      VITA: 700, VITD: 0.5, VITE: 2.5, VITK1: 8, CARTB: 400, CRYPX: 0, LUTN: 0,
    }),
  },
];

/* -------------------------------------------------------------------------- */
/* HOUSEHOLD MEASURES                                                         */
/* -------------------------------------------------------------------------- */

function hm(partial) {
  const edible = Number(partial.edibleGrams) || 0;
  const pct = partial.ediblePortionPercent ?? 100;
  return {
    multiplier: 1,
    ediblePortionPercent: pct,
    grossWeight: partial.grossWeight ?? (pct > 0 ? Math.round((edible / pct) * 10000) / 100 : edible),
    conversionSource: 'Household conversion',
    notes: partial.notes || null,
    ...partial,
  };
}

const HOUSEHOLD_MEASURES = [
  hm({ measureId: 'hm-rice-cup', foodId: 'food-rice-raw', name: 'cup (raw)', unitType: 'cup', edibleGrams: 180, notes: 'Raw rice cup — food-specific DEMO weight' }),
  hm({ measureId: 'hm-rice-tbsp', foodId: 'food-rice-raw', name: 'tablespoon (raw)', unitType: 'tablespoon', edibleGrams: 12 }),
  hm({ measureId: 'hm-atta-cup', foodId: 'food-wheat-flour', name: 'cup', unitType: 'cup', edibleGrams: 120 }),
  hm({ measureId: 'hm-chapati-piece', foodId: 'food-chapati', name: 'piece (medium)', unitType: 'piece', edibleGrams: 40 }),
  hm({ measureId: 'hm-toor-cup', foodId: 'food-toor-dal', name: 'cup (raw)', unitType: 'cup', edibleGrams: 200 }),
  hm({ measureId: 'hm-moong-cup', foodId: 'food-green-gram', name: 'cup (raw)', unitType: 'cup', edibleGrams: 200 }),
  hm({ measureId: 'hm-potato-piece', foodId: 'food-potato', name: 'piece (medium)', unitType: 'piece', edibleGrams: 90, grossWeight: 100, ediblePortionPercent: 90, notes: 'DEMO: ~10% peel loss' }),
  hm({ measureId: 'hm-tomato-piece', foodId: 'food-tomato', name: 'piece (medium)', unitType: 'piece', edibleGrams: 80 }),
  hm({ measureId: 'hm-onion-piece', foodId: 'food-onion', name: 'piece (medium)', unitType: 'piece', edibleGrams: 63, grossWeight: 70, ediblePortionPercent: 90, notes: 'DEMO: peel loss' }),
  hm({ measureId: 'hm-carrot-piece', foodId: 'food-carrot', name: 'piece (medium)', unitType: 'piece', edibleGrams: 54, grossWeight: 60, ediblePortionPercent: 90 }),
  hm({ measureId: 'hm-spinach-cup', foodId: 'food-spinach', name: 'cup (chopped)', unitType: 'cup', edibleGrams: 30 }),
  hm({ measureId: 'hm-milk-cup', foodId: 'food-milk-buffalo', name: 'cup', unitType: 'cup', edibleGrams: 240 }),
  hm({ measureId: 'hm-curd-cup', foodId: 'food-curd', name: 'cup', unitType: 'cup', edibleGrams: 200 }),
  hm({ measureId: 'hm-egg-piece', foodId: 'food-egg-hen', name: 'piece (whole)', unitType: 'piece', edibleGrams: 50, grossWeight: 55, ediblePortionPercent: 91, notes: 'DEMO: shell excluded' }),
  hm({ measureId: 'hm-chicken-piece', foodId: 'food-chicken', name: 'piece (medium)', unitType: 'piece', edibleGrams: 80 }),
  hm({ measureId: 'hm-banana-piece', foodId: 'food-banana', name: 'piece (medium)', unitType: 'piece', edibleGrams: 100, grossWeight: 118, ediblePortionPercent: 85, notes: 'DEMO: peel excluded' }),
  hm({ measureId: 'hm-apple-piece', foodId: 'food-apple', name: 'piece (medium)', unitType: 'piece', edibleGrams: 130, grossWeight: 150, ediblePortionPercent: 87, notes: 'DEMO: core/peel adjustment' }),
  hm({ measureId: 'hm-oil-tsp', foodId: 'food-mustard-oil', name: 'teaspoon', unitType: 'teaspoon', edibleGrams: 5 }),
  hm({ measureId: 'hm-oil-tbsp', foodId: 'food-mustard-oil', name: 'tablespoon', unitType: 'tablespoon', edibleGrams: 14 }),
  hm({ measureId: 'hm-sugar-tsp', foodId: 'food-sugar', name: 'teaspoon', unitType: 'teaspoon', edibleGrams: 4 }),
  hm({ measureId: 'hm-sugar-tbsp', foodId: 'food-sugar', name: 'tablespoon', unitType: 'tablespoon', edibleGrams: 12 }),
  hm({ measureId: 'hm-groundnut-packet', foodId: 'food-groundnut', name: 'small packet', unitType: 'packet', edibleGrams: 50 }),
  hm({ measureId: 'hm-tea-cup', foodId: 'food-tea', name: 'cup (infusion)', unitType: 'cup', edibleGrams: 150 }),
  hm({ measureId: 'hm-ghee-tsp', foodId: 'food-ghee', name: 'teaspoon', unitType: 'teaspoon', edibleGrams: 5 }),
  hm({ measureId: 'hm-mango-piece', foodId: 'food-mango', name: 'piece (medium)', unitType: 'piece', edibleGrams: 120, grossWeight: 150, ediblePortionPercent: 80, notes: 'DEMO: stone/skin excluded' }),
  hm({ measureId: 'hm-rice-katori', foodId: 'food-rice-raw', name: 'katori (cooked equiv.)', unitType: 'katori', edibleGrams: 150, notes: 'DEMO katori measure' }),
  hm({ measureId: 'hm-dal-katori', foodId: 'food-toor-dal', name: 'katori (cooked)', unitType: 'katori', edibleGrams: 120 }),
  hm({ measureId: 'hm-curd-bowl', foodId: 'food-curd', name: 'bowl', unitType: 'bowl', edibleGrams: 150 }),
  hm({ measureId: 'hm-milk-glass', foodId: 'food-milk-buffalo', name: 'glass', unitType: 'glass', edibleGrams: 200 }),
  hm({ measureId: 'hm-sugar-pinch', foodId: 'food-sugar', name: 'pinch', unitType: 'pinch', edibleGrams: 0.5 }),
  hm({ measureId: 'hm-groundnut-handful', foodId: 'food-groundnut', name: 'handful', unitType: 'handful', edibleGrams: 25 }),
  hm({ measureId: 'hm-oil-scoop', foodId: 'food-mustard-oil', name: 'scoop (small)', unitType: 'scoop', edibleGrams: 10 }),
];

/* -------------------------------------------------------------------------- */
/* PROJECTS                                                                   */
/* -------------------------------------------------------------------------- */

const PROJECTS = [
  {
    id: 'PRJ-NUT-001',
    name: 'Rural HH Dietary Assessment — Phase 1',
    description: 'DEMO project: 24-h recall collection in selected rural households.',
    ownerId: 'usr-researcher-001',
    status: 'active',
    assignedUsers: ['usr-researcher-001', 'usr-operator-001', 'usr-operator-002'],
    createdAt: '2026-03-01T06:00:00.000Z',
    startDate: '2026-03-01',
    endDate: '2026-12-31',
    protocol: {
      targetRecallDays: 2,
      meals: ['Breakfast', 'Lunch', 'Snack', 'Dinner'],
      notes: 'DEMO protocol: preferably two non-consecutive recall days per adult participant.',
    },
  },
  {
    id: 'PRJ-NUT-002',
    name: 'School Midday Meal Nutrient Audit',
    description: 'DEMO project: nutrient profiling of school meal recipes and baskets.',
    ownerId: 'usr-researcher-002',
    status: 'active',
    assignedUsers: ['usr-researcher-002', 'usr-operator-001', 'usr-admin-001'],
    createdAt: '2026-04-15T07:30:00.000Z',
    startDate: '2026-04-15',
    endDate: '2026-10-31',
    protocol: {
      targetRecallDays: 1,
      meals: ['Breakfast', 'Lunch', 'Snack'],
      notes: 'DEMO protocol: school-day meal focus; one recall day acceptable for MDM audit.',
    },
  },
  {
    id: 'PRJ-NUT-003',
    name: 'Urban Working Adults Pilot (Archived)',
    description: 'DEMO archived pilot for urban dietary diversity.',
    ownerId: 'usr-researcher-001',
    status: 'archived',
    assignedUsers: ['usr-researcher-001', 'usr-operator-002'],
    createdAt: '2025-11-01T05:00:00.000Z',
    startDate: '2025-11-01',
    endDate: '2026-01-31',
    protocol: {
      targetRecallDays: 3,
      meals: ['Breakfast', 'Lunch', 'Snack', 'Dinner'],
      notes: 'DEMO archived protocol.',
    },
  },
];

/* -------------------------------------------------------------------------- */
/* PARTICIPANTS                                                               */
/* -------------------------------------------------------------------------- */

const PARTICIPANTS = [
  {
    participantId: 'P-001', projectId: 'PRJ-NUT-001', name: 'Lakshmi Devi', age: 34, sex: 'F', status: 'active',
    activityLevel: 'moderate', reproductiveStatus: 'lactating', heightCm: 152, weightKg: 52,
    rdaProfileKey: 'adultFemale', needsRecalculation: false, flaggedAfterVersionChange: false,
    metadata: { village: 'Rampur', hhId: 'HH-12' },
  },
  {
    participantId: 'P-002', projectId: 'PRJ-NUT-001', name: 'Ramesh Yadav', age: 42, sex: 'M', status: 'active',
    activityLevel: 'heavy', reproductiveStatus: 'none', heightCm: 168, weightKg: 68,
    rdaProfileKey: 'adultMale', needsRecalculation: false, flaggedAfterVersionChange: false,
    metadata: { village: 'Rampur', hhId: 'HH-12' },
  },
  {
    participantId: 'P-003', projectId: 'PRJ-NUT-001', name: 'Sunita', age: 28, sex: 'F', status: 'active',
    activityLevel: 'sedentary', reproductiveStatus: 'pregnant', heightCm: 155, weightKg: 58,
    rdaProfileKey: 'adultFemale', needsRecalculation: true, flaggedAfterVersionChange: true,
    metadata: { village: 'Sitapur', hhId: 'HH-07' },
  },
  {
    participantId: 'P-004', projectId: 'PRJ-NUT-001', name: 'Amit Kumar', age: 9, sex: 'M', status: 'active',
    activityLevel: 'moderate', reproductiveStatus: 'none', heightCm: 128, weightKg: 26,
    rdaProfileKey: 'child', needsRecalculation: false, flaggedAfterVersionChange: false,
    metadata: { village: 'Sitapur', hhId: 'HH-07' },
  },
  {
    participantId: 'P-005', projectId: 'PRJ-NUT-002', name: 'Meera Joshi', age: 11, sex: 'F', status: 'active',
    activityLevel: 'moderate', reproductiveStatus: 'none', heightCm: 140, weightKg: 32,
    rdaProfileKey: 'child', needsRecalculation: false, flaggedAfterVersionChange: false,
    metadata: { school: 'GPS-North', grade: 6 },
  },
  {
    participantId: 'P-006', projectId: 'PRJ-NUT-002', name: 'Kabir Singh', age: 12, sex: 'M', status: 'active',
    activityLevel: 'heavy', reproductiveStatus: 'none', heightCm: 145, weightKg: 36,
    rdaProfileKey: 'child', needsRecalculation: false, flaggedAfterVersionChange: false,
    metadata: { school: 'GPS-North', grade: 7 },
  },
  {
    participantId: 'P-007', projectId: 'PRJ-NUT-003', name: 'Neha Verma', age: 29, sex: 'F', status: 'inactive',
    activityLevel: 'sedentary', reproductiveStatus: 'none', heightCm: 160, weightKg: 55,
    rdaProfileKey: 'adultFemale', needsRecalculation: false, flaggedAfterVersionChange: false,
    metadata: { city: 'Pune', occupation: 'IT' },
  },
  {
    participantId: 'P-008', projectId: 'PRJ-NUT-003', name: 'Arjun Rao', age: 35, sex: 'M', status: 'inactive',
    activityLevel: 'moderate', reproductiveStatus: 'none', heightCm: 175, weightKg: 78,
    rdaProfileKey: 'adultMale', needsRecalculation: false, flaggedAfterVersionChange: false,
    metadata: { city: 'Pune', occupation: 'Finance' },
  },
];

/* -------------------------------------------------------------------------- */
/* FOOD LISTS (BRD evaluation entity)                                         */
/* -------------------------------------------------------------------------- */

const FOOD_LISTS = [
  {
    listId: 'FL-001',
    name: 'Rural market basket — Rampur',
    type: 'market_basket',
    projectId: 'PRJ-NUT-001',
    status: 'published',
    description: 'DEMO curated list of commonly purchased foods for market-basket scoring.',
    items: [
      { foodId: 'food-rice-raw', quantity: 5, unitId: 'kg', grams: 5000, notes: 'Weekly rice' },
      { foodId: 'food-wheat-flour', quantity: 2, unitId: 'kg', grams: 2000, notes: null },
      { foodId: 'food-toor-dal', quantity: 1, unitId: 'kg', grams: 1000, notes: null },
      { foodId: 'food-mustard-oil', quantity: 1, unitId: 'l', grams: 1000, notes: null },
      { foodId: 'food-onion', quantity: 2, unitId: 'kg', grams: 2000, notes: null },
      { foodId: 'food-potato', quantity: 3, unitId: 'kg', grams: 3000, notes: null },
      { foodId: 'food-spinach', quantity: 500, unitId: 'g', grams: 500, notes: null },
      { foodId: 'food-milk-buffalo', quantity: 7, unitId: 'l', grams: 7000, notes: 'Weekly milk' },
    ],
    createdAt: '2026-08-01T10:00:00.000Z',
    updatedAt: '2026-09-01T10:00:00.000Z',
  },
  {
    listId: 'FL-002',
    name: 'MDM weekly menu items',
    type: 'menu_items',
    projectId: 'PRJ-NUT-002',
    status: 'draft',
    description: 'DEMO school midday-meal item list for nutrient scoring.',
    items: [
      { foodId: 'food-rice-raw', quantity: 100, unitId: 'g', grams: 100, notes: 'Per child portion' },
      { foodId: 'food-toor-dal', quantity: 30, unitId: 'g', grams: 30, notes: null },
      { foodId: 'food-potato', quantity: 50, unitId: 'g', grams: 50, notes: null },
      { foodId: 'food-mustard-oil', quantity: 8, unitId: 'g', grams: 8, notes: null },
      { foodId: 'food-milk-buffalo', quantity: 150, unitId: 'ml', grams: 150, notes: 'School milk' },
    ],
    createdAt: '2026-09-01T08:00:00.000Z',
    updatedAt: '2026-09-15T08:00:00.000Z',
  },
  {
    listId: 'FL-003',
    name: 'FFQ core cereals & pulses',
    type: 'ffq',
    projectId: 'PRJ-NUT-001',
    status: 'in_progress',
    description: 'DEMO food-frequency list for cereals and pulses.',
    items: [
      { foodId: 'food-rice-raw', quantity: 1, unitId: 'serving', grams: 120, notes: 'Typical serving' },
      { foodId: 'food-wheat-flour', quantity: 2, unitId: 'serving', grams: 80, notes: '2 chapati flour equiv.' },
      { foodId: 'food-toor-dal', quantity: 1, unitId: 'serving', grams: 40, notes: null },
      { foodId: 'food-green-gram', quantity: 1, unitId: 'serving', grams: 35, notes: null },
      { foodId: 'food-ragi', quantity: 1, unitId: 'serving', grams: 80, notes: null },
    ],
    createdAt: '2026-09-10T09:00:00.000Z',
    updatedAt: '2026-09-18T09:00:00.000Z',
  },
];

/* -------------------------------------------------------------------------- */
/* RECALLS                                                                    */
/* -------------------------------------------------------------------------- */

const RECALLS = [
  { recallId: 'REC-001', projectId: 'PRJ-NUT-001', participantId: 'P-001', date: '2026-09-10', sequence: 1, status: 'complete', reviewStatus: 'reviewed', notes: null },
  { recallId: 'REC-002', projectId: 'PRJ-NUT-001', participantId: 'P-001', date: '2026-09-11', sequence: 2, status: 'complete', reviewStatus: 'reviewed', notes: null },
  { recallId: 'REC-003', projectId: 'PRJ-NUT-001', participantId: 'P-002', date: '2026-09-10', sequence: 1, status: 'complete', reviewStatus: 'reviewed', notes: null },
  { recallId: 'REC-004', projectId: 'PRJ-NUT-001', participantId: 'P-003', date: '2026-09-12', sequence: 1, status: 'draft', reviewStatus: 'pending', notes: 'Incomplete draft — snack missing' },
  { recallId: 'REC-005', projectId: 'PRJ-NUT-001', participantId: 'P-004', date: '2026-09-12', sequence: 1, status: 'complete', reviewStatus: 'pending', notes: 'Child recall — caregiver assisted' },
  { recallId: 'REC-006', projectId: 'PRJ-NUT-002', participantId: 'P-005', date: '2026-09-15', sequence: 1, status: 'complete', reviewStatus: 'reviewed', notes: null },
  { recallId: 'REC-007', projectId: 'PRJ-NUT-002', participantId: 'P-006', date: '2026-09-15', sequence: 1, status: 'complete', reviewStatus: 'reviewed', notes: null },
  { recallId: 'REC-008', projectId: 'PRJ-NUT-003', participantId: 'P-007', date: '2026-01-20', sequence: 1, status: 'archived', reviewStatus: 'reviewed', notes: 'Archived with project' },
];

/* -------------------------------------------------------------------------- */
/* FOOD ENTRIES                                                               */
/* -------------------------------------------------------------------------- */

const FOOD_ENTRIES = [
  // REC-001 P-001 day 1
  { entryId: 'FE-001', recallId: 'REC-001', foodId: 'food-tea', grams: 150, measureId: 'hm-tea-cup', meal: 'Breakfast', notes: 'With sugar', status: 'confirmed' },
  { entryId: 'FE-002', recallId: 'REC-001', foodId: 'food-sugar', grams: 8, measureId: 'hm-sugar-tsp', meal: 'Breakfast', notes: '2 tsp', status: 'confirmed' },
  { entryId: 'FE-003', recallId: 'REC-001', foodId: 'food-milk-buffalo', grams: 100, measureId: null, meal: 'Breakfast', notes: 'In tea', status: 'confirmed' },
  { entryId: 'FE-004', recallId: 'REC-001', foodId: 'food-chapati', grams: 80, measureId: 'hm-chapati-piece', meal: 'Breakfast', notes: '2 pieces', status: 'confirmed' },
  { entryId: 'FE-005', recallId: 'REC-001', foodId: 'food-potato', grams: 80, measureId: null, meal: 'Breakfast', notes: 'Aloo sabzi', status: 'confirmed' },
  { entryId: 'FE-006', recallId: 'REC-001', foodId: 'food-mustard-oil', grams: 10, measureId: 'hm-oil-tsp', meal: 'Breakfast', notes: 'Cooking oil', status: 'confirmed' },
  { entryId: 'FE-007', recallId: 'REC-001', foodId: 'food-rice-raw', grams: 120, measureId: null, meal: 'Lunch', notes: 'Cooked rice approx raw wt', status: 'confirmed' },
  { entryId: 'FE-008', recallId: 'REC-001', foodId: 'food-toor-dal', grams: 40, measureId: null, meal: 'Lunch', notes: 'Dal', status: 'confirmed' },
  { entryId: 'FE-009', recallId: 'REC-001', foodId: 'food-spinach', grams: 60, measureId: 'hm-spinach-cup', meal: 'Lunch', notes: 'Palak sabzi', status: 'confirmed' },
  { entryId: 'FE-010', recallId: 'REC-001', foodId: 'food-onion', grams: 30, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-011', recallId: 'REC-001', foodId: 'food-tomato', grams: 40, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-012', recallId: 'REC-001', foodId: 'food-mustard-oil', grams: 14, measureId: 'hm-oil-tbsp', meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-013', recallId: 'REC-001', foodId: 'food-curd', grams: 100, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-014', recallId: 'REC-001', foodId: 'food-chapati', grams: 80, measureId: 'hm-chapati-piece', meal: 'Dinner', notes: '2 pieces', status: 'confirmed' },
  { entryId: 'FE-015', recallId: 'REC-001', foodId: 'food-green-gram', grams: 35, measureId: null, meal: 'Dinner', notes: 'Moong dal', status: 'confirmed' },
  { entryId: 'FE-016', recallId: 'REC-001', foodId: 'food-banana', grams: 100, measureId: 'hm-banana-piece', meal: 'Snack', notes: null, status: 'confirmed' },

  // REC-002 P-001 day 2
  { entryId: 'FE-017', recallId: 'REC-002', foodId: 'food-chapati', grams: 120, measureId: null, meal: 'Breakfast', notes: '3 pieces', status: 'confirmed' },
  { entryId: 'FE-018', recallId: 'REC-002', foodId: 'food-egg-hen', grams: 50, measureId: 'hm-egg-piece', meal: 'Breakfast', notes: 'Boiled', status: 'confirmed' },
  { entryId: 'FE-019', recallId: 'REC-002', foodId: 'food-tea', grams: 150, measureId: 'hm-tea-cup', meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-020', recallId: 'REC-002', foodId: 'food-sugar', grams: 4, measureId: 'hm-sugar-tsp', meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-021', recallId: 'REC-002', foodId: 'food-rice-raw', grams: 100, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-022', recallId: 'REC-002', foodId: 'food-chicken', grams: 80, measureId: 'hm-chicken-piece', meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-023', recallId: 'REC-002', foodId: 'food-onion', grams: 40, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-024', recallId: 'REC-002', foodId: 'food-tomato', grams: 40, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-025', recallId: 'REC-002', foodId: 'food-mustard-oil', grams: 15, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-026', recallId: 'REC-002', foodId: 'food-apple', grams: 150, measureId: 'hm-apple-piece', meal: 'Snack', notes: null, status: 'confirmed' },
  { entryId: 'FE-027', recallId: 'REC-002', foodId: 'food-chapati', grams: 80, measureId: null, meal: 'Dinner', notes: null, status: 'confirmed' },
  { entryId: 'FE-028', recallId: 'REC-002', foodId: 'food-carrot', grams: 60, measureId: 'hm-carrot-piece', meal: 'Dinner', notes: null, status: 'confirmed' },
  { entryId: 'FE-029', recallId: 'REC-002', foodId: 'food-curd', grams: 150, measureId: null, meal: 'Dinner', notes: null, status: 'confirmed' },

  // REC-003 P-002
  { entryId: 'FE-030', recallId: 'REC-003', foodId: 'food-chapati', grams: 160, measureId: null, meal: 'Breakfast', notes: '4 pieces', status: 'confirmed' },
  { entryId: 'FE-031', recallId: 'REC-003', foodId: 'food-milk-buffalo', grams: 240, measureId: 'hm-milk-cup', meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-032', recallId: 'REC-003', foodId: 'food-rice-raw', grams: 150, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-033', recallId: 'REC-003', foodId: 'food-toor-dal', grams: 50, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-034', recallId: 'REC-003', foodId: 'food-potato', grams: 100, measureId: 'hm-potato-piece', meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-035', recallId: 'REC-003', foodId: 'food-mustard-oil', grams: 20, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-036', recallId: 'REC-003', foodId: 'food-groundnut', grams: 30, measureId: null, meal: 'Snack', notes: null, status: 'confirmed' },
  { entryId: 'FE-037', recallId: 'REC-003', foodId: 'food-chapati', grams: 120, measureId: null, meal: 'Dinner', notes: null, status: 'confirmed' },
  { entryId: 'FE-038', recallId: 'REC-003', foodId: 'food-spinach', grams: 80, measureId: null, meal: 'Dinner', notes: null, status: 'confirmed' },

  // REC-004 P-003 draft
  { entryId: 'FE-039', recallId: 'REC-004', foodId: 'food-tea', grams: 150, measureId: 'hm-tea-cup', meal: 'Breakfast', notes: 'Draft entry', status: 'draft' },
  { entryId: 'FE-040', recallId: 'REC-004', foodId: 'food-chapati', grams: 80, measureId: null, meal: 'Breakfast', notes: null, status: 'draft' },

  // REC-005 P-004 child
  { entryId: 'FE-041', recallId: 'REC-005', foodId: 'food-milk-buffalo', grams: 200, measureId: null, meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-042', recallId: 'REC-005', foodId: 'food-banana', grams: 100, measureId: 'hm-banana-piece', meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-043', recallId: 'REC-005', foodId: 'food-rice-raw', grams: 80, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-044', recallId: 'REC-005', foodId: 'food-curd', grams: 100, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-045', recallId: 'REC-005', foodId: 'food-chapati', grams: 40, measureId: 'hm-chapati-piece', meal: 'Dinner', notes: null, status: 'confirmed' },
  { entryId: 'FE-046', recallId: 'REC-005', foodId: 'food-egg-hen', grams: 50, measureId: 'hm-egg-piece', meal: 'Dinner', notes: null, status: 'confirmed' },

  // REC-006 school child
  { entryId: 'FE-047', recallId: 'REC-006', foodId: 'food-rice-raw', grams: 100, measureId: null, meal: 'Lunch', notes: 'MDM', status: 'confirmed' },
  { entryId: 'FE-048', recallId: 'REC-006', foodId: 'food-toor-dal', grams: 30, measureId: null, meal: 'Lunch', notes: 'MDM', status: 'confirmed' },
  { entryId: 'FE-049', recallId: 'REC-006', foodId: 'food-potato', grams: 50, measureId: null, meal: 'Lunch', notes: 'MDM', status: 'confirmed' },
  { entryId: 'FE-050', recallId: 'REC-006', foodId: 'food-mustard-oil', grams: 8, measureId: null, meal: 'Lunch', notes: 'MDM', status: 'confirmed' },
  { entryId: 'FE-051', recallId: 'REC-006', foodId: 'food-milk-buffalo', grams: 150, measureId: null, meal: 'Snack', notes: 'School milk', status: 'confirmed' },

  // REC-007
  { entryId: 'FE-052', recallId: 'REC-007', foodId: 'food-ragi', grams: 80, measureId: null, meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-053', recallId: 'REC-007', foodId: 'food-milk-buffalo', grams: 150, measureId: null, meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-054', recallId: 'REC-007', foodId: 'food-rice-raw', grams: 100, measureId: null, meal: 'Lunch', notes: 'MDM', status: 'confirmed' },
  { entryId: 'FE-055', recallId: 'REC-007', foodId: 'food-bengal-gram', grams: 35, measureId: null, meal: 'Lunch', notes: 'MDM', status: 'confirmed' },
  { entryId: 'FE-056', recallId: 'REC-007', foodId: 'food-carrot', grams: 40, measureId: null, meal: 'Lunch', notes: null, status: 'confirmed' },
  { entryId: 'FE-057', recallId: 'REC-007', foodId: 'food-mango', grams: 100, measureId: null, meal: 'Snack', notes: null, status: 'confirmed' },

  // REC-008 archived
  { entryId: 'FE-058', recallId: 'REC-008', foodId: 'food-chapati', grams: 100, measureId: null, meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-059', recallId: 'REC-008', foodId: 'food-ghee', grams: 10, measureId: 'hm-ghee-tsp', meal: 'Breakfast', notes: null, status: 'confirmed' },
  { entryId: 'FE-060', recallId: 'REC-008', foodId: 'food-apple', grams: 150, measureId: 'hm-apple-piece', meal: 'Snack', notes: null, status: 'confirmed' },
];

/* -------------------------------------------------------------------------- */
/* RECIPES                                                                    */
/* -------------------------------------------------------------------------- */

const RECIPES = [
  {
    recipeId: 'RCP-001',
    name: 'Dal tadka (demo)',
    projectId: 'PRJ-NUT-001',
    status: 'published',
    publishedAsFoodId: null,
    publishRequested: false,
    ingredients: [
      { foodId: 'food-toor-dal', grams: 40 },
      { foodId: 'food-onion', grams: 20 },
      { foodId: 'food-tomato', grams: 30 },
      { foodId: 'food-mustard-oil', grams: 10 },
    ],
    // Cooked weight < raw sum to demonstrate yield ≠ raw weight (DEMO assumption)
    finalCookedWeightGrams: 85,
    servingSizeGrams: 100,
    nutrientRetentionFactor: null,
    yieldNotes: 'DEMO cooked weight configured for illustration — not a lab-validated yield.',
    createdAt: '2026-05-01T10:00:00.000Z',
  },
  {
    recipeId: 'RCP-002',
    name: 'Aloo palak (demo)',
    projectId: 'PRJ-NUT-001',
    status: 'published',
    publishedAsFoodId: null,
    publishRequested: false,
    ingredients: [
      { foodId: 'food-potato', grams: 80 },
      { foodId: 'food-spinach', grams: 60 },
      { foodId: 'food-onion', grams: 20 },
      { foodId: 'food-mustard-oil', grams: 8 },
    ],
    finalCookedWeightGrams: 140,
    servingSizeGrams: 120,
    nutrientRetentionFactor: null,
    yieldNotes: 'DEMO cooked weight — water loss assumed illustratively.',
    createdAt: '2026-05-02T10:00:00.000Z',
  },
  {
    recipeId: 'RCP-003',
    name: 'School khichdi (demo)',
    projectId: 'PRJ-NUT-002',
    status: 'published',
    publishedAsFoodId: null,
    publishRequested: true,
    ingredients: [
      { foodId: 'food-rice-raw', grams: 60 },
      { foodId: 'food-green-gram', grams: 30 },
      { foodId: 'food-carrot', grams: 20 },
      { foodId: 'food-mustard-oil', grams: 5 },
    ],
    finalCookedWeightGrams: 280,
    servingSizeGrams: 150,
    nutrientRetentionFactor: 0.95,
    yieldNotes: 'DEMO: cooked weight includes absorbed water; retention factor 0.95 is illustrative only.',
    createdAt: '2026-06-10T09:00:00.000Z',
  },
  {
    recipeId: 'RCP-004',
    name: 'Ragi porridge (draft)',
    projectId: null,
    status: 'draft',
    publishedAsFoodId: null,
    publishRequested: false,
    ingredients: [
      { foodId: 'food-ragi', grams: 40 },
      { foodId: 'food-milk-buffalo', grams: 150 },
      { foodId: 'food-sugar', grams: 8 },
    ],
    finalCookedWeightGrams: null,
    servingSizeGrams: 200,
    nutrientRetentionFactor: null,
    yieldNotes: 'Draft — cooked weight not yet configured; engine will assume raw = cooked until set.',
    createdAt: '2026-08-01T12:00:00.000Z',
  },
];

/* -------------------------------------------------------------------------- */
/* FOOD BASKETS                                                               */
/* -------------------------------------------------------------------------- */

const FOOD_BASKETS = [
  {
    basketId: 'BKT-001',
    projectId: 'PRJ-NUT-002',
    name: 'MDM weekly staple basket (demo)',
    items: [
      { foodId: 'food-rice-raw', grams: 5000 },
      { foodId: 'food-toor-dal', grams: 1000 },
      { foodId: 'food-mustard-oil', grams: 500 },
      { foodId: 'food-potato', grams: 2000 },
    ],
  },
  {
    basketId: 'BKT-002',
    projectId: 'PRJ-NUT-001',
    name: 'Household weekly basket (demo)',
    items: [
      { foodId: 'food-wheat-flour', grams: 3500 },
      { foodId: 'food-rice-raw', grams: 2000 },
      { foodId: 'food-toor-dal', grams: 500 },
      { foodId: 'food-mustard-oil', grams: 400 },
      { foodId: 'food-sugar', grams: 500 },
      { foodId: 'food-milk-buffalo', grams: 3500 },
      { foodId: 'food-onion', grams: 1000 },
      { foodId: 'food-potato', grams: 1500 },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* PENDING APPROVALS                                                          */
/* -------------------------------------------------------------------------- */

const PENDING_APPROVALS = [
  {
    approvalId: 'APR-001',
    type: 'new_food',
    proposedBy: 'usr-operator-001',
    submittedAt: '2026-09-18T08:30:00.000Z',
    status: 'pending',
    payload: {
      code: 'VEG-BOTTLE-GOURD',
      name: 'Bottle gourd (lauki)',
      aliases: ['lauki', 'doodhi'],
      foodGroupId: 'fg-oveg',
      source: SOURCE_INHOUSE,
      sourceVersion: SOURCE_VERSION,
      nutrients: nutrientsOf({
        ENERC: 14, PROTCNT: 0.6, FAT: 0.1, CHOCDF: 2.8, FIBTG: 1.0,
        CA: 20, FE: 0.3, ZN: 0.2, MG: 10, P: 15, NA: 2, K: 140,
        VITC: 10, THIA: 0.03, RIBF: 0.02, NIA: 0.3, VITB6A: 0.05, FOL: 10, VITB12: 0,
        VITA: 5, VITD: 0, VITE: 0.1, VITK1: 2, CARTB: 30, CRYPX: 0, LUTN: 40,
      }),
    },
  },
  {
    approvalId: 'APR-002',
    type: 'new_food',
    proposedBy: 'usr-researcher-002',
    submittedAt: '2026-09-20T11:00:00.000Z',
    status: 'changes_requested',
    requestChangesNote: 'Please add folate and vitamin B6 values or mark as unavailable (null). Confirm indigenous source citation.',
    payload: {
      code: 'MISC-JAGGERY',
      name: 'Jaggery (gur)',
      aliases: ['gur', 'gud'],
      foodGroupId: 'fg-sugars',
      source: SOURCE_INDIGENOUS,
      sourceVersion: SOURCE_VERSION,
      nutrients: nutrientsOf({
        ENERC: 383, PROTCNT: 0.4, FAT: 0.1, CHOCDF: 95.0, FIBTG: 0,
        CA: 80, FE: 2.5, ZN: 0.4, MG: 70, P: 40, NA: 20, K: 100,
        VITC: 0, THIA: 0.02, RIBF: 0.05, NIA: 0.2, VITB6A: null, FOL: null, VITB12: 0,
        VITA: 0, VITD: 0, VITE: null, VITK1: null, CARTB: 0, CRYPX: 0, LUTN: 0,
      }),
    },
  },
  {
    approvalId: 'APR-003',
    type: 'publish_recipe',
    proposedBy: 'usr-researcher-002',
    submittedAt: '2026-09-22T09:00:00.000Z',
    status: 'pending',
    payload: {
      recipeId: 'RCP-003',
      code: 'RECIPE-SCHOOL-KHICHDI',
      name: 'School khichdi (from recipe)',
      aliases: ['khichdi', 'MDM khichdi'],
      foodGroupId: 'fg-cereals',
      source: SOURCE_INHOUSE,
      sourceVersion: SOURCE_VERSION,
      notes: 'Publish cooked recipe as reference food for recall entry.',
    },
  },
];

/* -------------------------------------------------------------------------- */
/* VERSION HISTORY                                                            */
/* -------------------------------------------------------------------------- */

const VERSION_HISTORY = [
  {
    versionId: 'VER-2026-08',
    version: '2026.08',
    releasedAt: '2026-08-01T00:00:00.000Z',
    changelog: 'Initial reference pack with core Indian foods.',
  },
  {
    versionId: 'VER-2026-09',
    version: '2026.09',
    releasedAt: '2026-09-01T00:00:00.000Z',
    changelog: 'Added carotenoid fields and household measures for pulses.',
  },
  {
    versionId: 'VER-2026-10',
    version: '2026.10',
    releasedAt: '2026-10-01T00:00:00.000Z',
    changelog: 'Current seed. Added ragi, mango, bengal gram, ghee. Incomplete tea micronutrients flagged.',
  },
];

/* -------------------------------------------------------------------------- */
/* AUDIT LOGS                                                                 */
/* -------------------------------------------------------------------------- */

const AUDIT_LOGS = [
  { logId: 'AUD-001', at: '2026-09-10T09:00:00.000Z', userId: 'usr-operator-001', action: 'create_recall', entityType: 'recall', entityId: 'REC-001', details: 'Created recall for P-001' },
  { logId: 'AUD-002', at: '2026-09-10T09:45:00.000Z', userId: 'usr-operator-001', action: 'add_food_entry', entityType: 'food_entry', entityId: 'FE-001', details: 'Added tea to Breakfast' },
  { logId: 'AUD-003', at: '2026-09-12T14:00:00.000Z', userId: 'usr-researcher-001', action: 'update_project', entityType: 'project', entityId: 'PRJ-NUT-001', details: 'Assigned operator Suresh' },
  { logId: 'AUD-004', at: '2026-09-18T08:30:00.000Z', userId: 'usr-operator-001', action: 'submit_food_approval', entityType: 'approval', entityId: 'APR-001', details: 'Proposed Bottle gourd' },
  { logId: 'AUD-005', at: '2026-09-20T11:00:00.000Z', userId: 'usr-researcher-002', action: 'submit_food_approval', entityType: 'approval', entityId: 'APR-002', details: 'Proposed Jaggery' },
  { logId: 'AUD-006', at: '2026-10-01T00:05:00.000Z', userId: 'usr-admin-001', action: 'reference_version_refresh', entityType: 'version', entityId: 'VER-2026-10', details: 'Simulated monthly reference refresh to 2026.10-DEMO' },
  { logId: 'AUD-007', at: '2026-09-15T10:20:00.000Z', userId: 'usr-operator-001', action: 'import_error', entityType: 'import', entityId: 'IMP-ERR-01', details: 'Row 4: missing grams for foodCode CEREAL-RICE-RAW' },
];

/* -------------------------------------------------------------------------- */
/* NOTIFICATIONS                                                              */
/* -------------------------------------------------------------------------- */

const NOTIFICATIONS = [
  {
    id: 'NTF-001',
    type: 'pending_approval',
    title: 'New food awaiting approval',
    message: 'Bottle gourd (lauki) submitted by Ravi Kumar — awaiting approval.',
    userId: 'usr-admin-001',
    read: false,
    createdAt: '2026-09-18T08:31:00.000Z',
    link: '/approvals/APR-001',
  },
  {
    id: 'NTF-002',
    type: 'pending_approval',
    title: 'New food awaiting approval',
    message: 'Jaggery (gur) submitted by Anjali Mehta — awaiting approval.',
    userId: 'usr-admin-001',
    read: false,
    createdAt: '2026-09-20T11:01:00.000Z',
    link: '/approvals/APR-002',
  },
  {
    id: 'NTF-003',
    type: 'db_change',
    title: 'Reference data updated',
    message: 'Reference version advanced to 2026.10.',
    userId: null,
    read: false,
    createdAt: '2026-10-01T00:06:00.000Z',
    link: '/admin/versions',
  },
  {
    id: 'NTF-004',
    type: 'import_error',
    title: 'Import validation error',
    message: '1 row failed during dietary recall CSV import (missing grams).',
    userId: 'usr-operator-001',
    read: true,
    createdAt: '2026-09-15T10:21:00.000Z',
    link: '/import',
  },
];

/* -------------------------------------------------------------------------- */
/* SETTINGS                                                                   */
/* -------------------------------------------------------------------------- */

const SETTINGS = {
  app: {
    appName: 'TGI Nutrient Lab',
    locale: 'en-IN',
    defaultMealOrder: ['Breakfast', 'Lunch', 'Snack', 'Dinner'],
    referenceVersion: SOURCE_VERSION,
    demoMode: false,
  },
  dietaryRecommendations: {
    disclaimer: 'Sample RDA values for comparison within this application.',
    source: 'Application RDA samples',
    version: '1.0',
    profiles: {
      adultMale: {
        key: 'adultMale',
        label: 'Adult male',
        category: 'adult',
        ageGroup: '18–60 y',
        sex: 'male',
        lifeStage: 'adult',
        source: 'Application RDA samples',
        version: '1.0',
        disclaimer: 'Sample RDA values for comparison within this application.',
        values: {
          ENERC: 2320, PROTCNT: 54, FAT: 30, CHOCDF: 330, FIBTG: 30,
          CA: 1000, FE: 19, ZN: 17, MG: 340, P: 1000, NA: 2000, K: 3500,
          VITC: 80, THIA: 1.4, RIBF: 2.0, NIA: 16, VITB6A: 1.9, FOL: 300, VITB12: 2.2,
          VITA: 1000, VITD: 10, VITE: 10, VITK1: 55,
        },
      },
      adultFemale: {
        key: 'adultFemale',
        label: 'Adult female',
        category: 'adult',
        ageGroup: '18–60 y',
        sex: 'female',
        lifeStage: 'adult',
        source: 'Application RDA samples',
        version: '1.0',
        disclaimer: 'Sample RDA values for comparison within this application.',
        values: {
          ENERC: 1900, PROTCNT: 46, FAT: 25, CHOCDF: 270, FIBTG: 25,
          CA: 1000, FE: 29, ZN: 13, MG: 310, P: 1000, NA: 2000, K: 3500,
          VITC: 65, THIA: 1.1, RIBF: 1.6, NIA: 12, VITB6A: 1.9, FOL: 300, VITB12: 2.2,
          VITA: 840, VITD: 10, VITE: 8, VITK1: 55,
        },
      },
      child: {
        key: 'child',
        label: 'Child (school age)',
        category: 'child',
        ageGroup: '6–12 y',
        sex: 'mixed',
        lifeStage: 'child',
        source: 'Application RDA samples',
        version: '1.0',
        disclaimer: 'Sample RDA values for comparison within this application.',
        values: {
          ENERC: 1600, PROTCNT: 25, FAT: 25, CHOCDF: 220, FIBTG: 18,
          CA: 600, FE: 12, ZN: 8, MG: 150, P: 600, NA: 1500, K: 2500,
          VITC: 40, THIA: 0.8, RIBF: 1.0, NIA: 10, VITB6A: 1.0, FOL: 150, VITB12: 1.5,
          VITA: 480, VITD: 10, VITE: 6, VITK1: 30,
        },
      },
    },
    // Backward-compatible flat keys used by older report screens
    adultMale: {
      ENERC: 2320, PROTCNT: 54, FAT: 30, CHOCDF: 330, FIBTG: 30,
      CA: 1000, FE: 19, ZN: 17, MG: 340, P: 1000, NA: 2000, K: 3500,
      VITC: 80, THIA: 1.4, RIBF: 2.0, NIA: 16, VITB6A: 1.9, FOL: 300, VITB12: 2.2,
      VITA: 1000, VITD: 10, VITE: 10, VITK1: 55,
    },
    adultFemale: {
      ENERC: 1900, PROTCNT: 46, FAT: 25, CHOCDF: 270, FIBTG: 25,
      CA: 1000, FE: 29, ZN: 13, MG: 310, P: 1000, NA: 2000, K: 3500,
      VITC: 65, THIA: 1.1, RIBF: 1.6, NIA: 12, VITB6A: 1.9, FOL: 300, VITB12: 2.2,
      VITA: 840, VITD: 10, VITE: 8, VITK1: 55,
    },
    child: {
      ENERC: 1600, PROTCNT: 25, FAT: 25, CHOCDF: 220, FIBTG: 18,
      CA: 600, FE: 12, ZN: 8, MG: 150, P: 600, NA: 1500, K: 2500,
      VITC: 40, THIA: 0.8, RIBF: 1.0, NIA: 10, VITB6A: 1.0, FOL: 150, VITB12: 1.5,
      VITA: 480, VITD: 10, VITE: 6, VITK1: 30,
    },
  },
  dietDiversity: {
    disclaimer: 'Diet diversity score counts food groups meeting configured minimum grams.',
    scoringMethod: 'count_groups_meeting_min_grams',
    methodologyName: 'Food-group count',
    methodologyVersion: '1.0',
    populationCategory: 'general',
    maxScore: 12,
    useGroupMinGrams: true,
    groups: FOOD_GROUPS.map((g) => ({
      foodGroupId: g.id,
      minGrams: g.diversityMinGrams,
    })),
  },
};

/* -------------------------------------------------------------------------- */
/* EXPORT                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Returns a deep-cloned full application state suitable for localStorage seeding.
 */
export function getInitialSeedData() {
  const seededAt = new Date().toISOString();
  return deepClone({
    users: USERS,
    nutrients: NUTRIENTS,
    foodGroups: FOOD_GROUPS,
    foods: REFERENCE_FOODS,
    householdMeasures: HOUSEHOLD_MEASURES,
    projects: PROJECTS,
    participants: PARTICIPANTS,
    recalls: RECALLS,
    foodEntries: FOOD_ENTRIES,
    recipes: RECIPES,
    foodBaskets: FOOD_BASKETS,
    foodLists: FOOD_LISTS,
    pendingApprovals: PENDING_APPROVALS,
    versionHistory: VERSION_HISTORY,
    auditLogs: AUDIT_LOGS,
    notifications: NOTIFICATIONS,
    calculationHistory: [],
    settings: SETTINGS,
    session: {
      currentUserId: null,
      token: null,
    },
    meta: {
      demoDisclaimer: '',
      referenceVersion: SOURCE_VERSION,
      seededAt,
      passwordNote: 'Sample users use password: demo123',
      storageSchemaVersion: 3,
    },
  });
}

export {
  DEMO_PASSWORD,
  SOURCE_VERSION,
  NUTRIENTS,
  FOOD_GROUPS,
  REFERENCE_FOODS,
  USERS,
};
