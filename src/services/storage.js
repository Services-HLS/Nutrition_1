import { getInitialSeedData, SOURCE_VERSION } from '../data/seedData.js';

export const STORAGE_KEY = 'gi_nutrient_calculator_v1';
export const STORAGE_SCHEMA_VERSION = 3;

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Validate that a parsed state object looks like app state.
 * @param {unknown} state
 */
function isValidState(state) {
  if (!state || typeof state !== 'object') return false;
  const required = [
    'users',
    'nutrients',
    'foodGroups',
    'foods',
    'projects',
    'participants',
    'recalls',
    'foodEntries',
    'settings',
    'meta',
  ];
  return required.every((key) => Object.prototype.hasOwnProperty.call(state, key));
}

/**
 * Migrate older localStorage payloads safely without wiping user demo edits.
 * Adds missing collections / fields introduced in later prototype versions.
 */
export function migrateState(state) {
  if (!state || typeof state !== 'object') return getInitialSeedData();

  const seed = getInitialSeedData();
  const next = { ...state };

  const ensureArray = (key) => {
    if (!Array.isArray(next[key])) next[key] = seed[key] || [];
  };

  [
    'users',
    'nutrients',
    'foodGroups',
    'foods',
    'householdMeasures',
    'projects',
    'participants',
    'recalls',
    'foodEntries',
    'recipes',
    'foodBaskets',
    'foodLists',
    'pendingApprovals',
    'versionHistory',
    'auditLogs',
    'notifications',
    'calculationHistory',
  ].forEach(ensureArray);

  if (!next.settings || typeof next.settings !== 'object') {
    next.settings = seed.settings;
  } else {
    next.settings = {
      ...seed.settings,
      ...next.settings,
      app: { ...seed.settings.app, ...(next.settings.app || {}) },
      dietaryRecommendations: {
        ...seed.settings.dietaryRecommendations,
        ...(next.settings.dietaryRecommendations || {}),
      },
      dietDiversity: {
        ...seed.settings.dietDiversity,
        ...(next.settings.dietDiversity || {}),
      },
    };
  }

  // Keep product branding current for existing localStorage installs
  const legacyNames = new Set(['GI Nutrient Lab', 'Nutrient Calculator', 'GI NUTRIENT LAB']);
  if (legacyNames.has(next.settings?.app?.appName)) {
    next.settings = {
      ...next.settings,
      app: { ...next.settings.app, appName: seed.settings?.app?.appName || 'TGI Nutrient Lab' },
    };
  }

  if (!next.meta || typeof next.meta !== 'object') {
    next.meta = seed.meta;
  } else {
    next.meta = {
      ...seed.meta,
      ...next.meta,
      referenceVersion: next.meta.referenceVersion || seed.meta.referenceVersion || SOURCE_VERSION,
    };
  }

  if (!next.session || typeof next.session !== 'object') {
    next.session = { currentUserId: null, token: null };
  }

  // Enrich household measures with conversion metadata when absent
  next.householdMeasures = (next.householdMeasures || []).map((m) => ({
    multiplier: 1,
    ediblePortionPercent: 100,
    grossWeight: m.grossWeight ?? m.edibleGrams ?? null,
    conversionSource: m.conversionSource || 'Household conversion',
    notes: m.notes || null,
    ...m,
  }));

  // Enrich recipes with cooked-weight / serving fields when absent
  next.recipes = (next.recipes || []).map((r) => ({
    finalCookedWeightGrams: r.finalCookedWeightGrams ?? null,
    servingSizeGrams: r.servingSizeGrams ?? null,
    nutrientRetentionFactor: r.nutrientRetentionFactor ?? null,
    yieldNotes: r.yieldNotes || null,
    ...r,
  }));

  // Enrich projects with study configuration fields
  next.projects = (next.projects || []).map((p) => ({
    startDate: p.startDate || (p.createdAt ? String(p.createdAt).slice(0, 10) : null),
    endDate: p.endDate || null,
    protocol: p.protocol || {
      targetRecallDays: 2,
      meals: ['Breakfast', 'Lunch', 'Snack', 'Dinner'],
      notes: 'Configurable per project',
    },
    ...p,
  }));

  // Enrich recalls with review status / notes / WIP / evaluation mode
  next.recalls = (next.recalls || []).map((r) => ({
    reviewStatus: r.reviewStatus || (r.status === 'complete' ? 'reviewed' : 'pending'),
    notes: r.notes || null,
    evaluationPurpose: r.evaluationPurpose || 'individual',
    evaluationMode: r.evaluationMode || '24h_recall',
    menuDescription: r.menuDescription || '',
    wipStatus:
      r.wipStatus ||
      (r.status === 'complete'
        ? 'complete'
        : r.status === 'draft'
          ? 'draft'
          : 'in_progress'),
    needsRecalculation: r.needsRecalculation === true,
    ...r,
  }));

  // Enrich participants with BRD profile fields for adequacy
  next.participants = (next.participants || []).map((p) => {
    let rdaProfileKey = p.rdaProfileKey;
    if (!rdaProfileKey) {
      if (p.age != null && Number(p.age) < 18) rdaProfileKey = 'child';
      else if (p.sex === 'M') rdaProfileKey = 'adultMale';
      else rdaProfileKey = 'adultFemale';
    }
    return {
      activityLevel: p.activityLevel || 'moderate',
      reproductiveStatus: p.reproductiveStatus || 'none',
      heightCm: p.heightCm ?? null,
      weightKg: p.weightKg ?? null,
      rdaProfileKey,
      needsRecalculation: p.needsRecalculation === true,
      flaggedAfterVersionChange: p.flaggedAfterVersionChange === true,
      ...p,
      rdaProfileKey: p.rdaProfileKey || rdaProfileKey,
    };
  });

  // Enrich recipes with publish workflow fields
  next.recipes = (next.recipes || []).map((r) => ({
    publishedAsFoodId: r.publishedAsFoodId ?? null,
    publishRequested: r.publishRequested === true,
    ...r,
  }));

  // Enrich food entries with quantity unit / dish description
  next.foodEntries = (next.foodEntries || []).map((e) => ({
    quantity: e.quantity ?? e.grams ?? null,
    unitId: e.unitId || 'g',
    dishDescription: e.dishDescription || e.notes || '',
    recipeId: e.recipeId || null,
    ...e,
  }));

  // Seed food lists if missing (schema v3)
  if (!Array.isArray(next.foodLists) || next.foodLists.length === 0) {
    next.foodLists = seed.foodLists || [];
  }

  // Food groups: ensure description
  next.foodGroups = (next.foodGroups || []).map((g) => ({
    description: g.description || '',
    ...g,
  }));

  next.meta.storageSchemaVersion = STORAGE_SCHEMA_VERSION;
  return next;
}

/**
 * Load application state from localStorage.
 * Seeds and persists if empty or corrupt. Migrates older valid payloads.
 */
export function loadState() {
  if (!isBrowser()) {
    return migrateState(getInitialSeedData());
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = migrateState(getInitialSeedData());
      saveState(seeded);
      return seeded;
    }

    const parsed = JSON.parse(raw);
    if (!isValidState(parsed)) {
      const seeded = migrateState(getInitialSeedData());
      saveState(seeded);
      return seeded;
    }

    const migrated = migrateState(parsed);
    // Persist migration upgrades so subsequent loads are consistent
    if (parsed.meta?.storageSchemaVersion !== STORAGE_SCHEMA_VERSION) {
      saveState(migrated);
    }
    return migrated;
  } catch {
    const seeded = migrateState(getInitialSeedData());
    saveState(seeded);
    return seeded;
  }
}

/**
 * Persist application state to localStorage.
 * @param {object} state
 */
export function saveState(state) {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Clear storage and re-seed from demo data.
 * @returns {object} fresh seeded state
 */
export function resetToSeed() {
  const seeded = migrateState(getInitialSeedData());
  saveState(seeded);
  return seeded;
}
