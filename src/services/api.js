import { loadState, saveState } from './storage.js';
import { SOURCE_VERSION } from '../data/seedData.js';
import { can } from '../utils/permissions.js';
import {
  calculateRecallSummary,
  createCalculationSnapshot,
  stampCalculation,
} from './calculation.js';

const MIN_DELAY = 150;
const MAX_DELAY = 400;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function artificialDelay() {
  const ms = MIN_DELAY + Math.floor(Math.random() * (MAX_DELAY - MIN_DELAY + 1));
  return delay(ms);
}

function ok(data) {
  return { data, error: null };
}

function fail(message, code = 'ERROR') {
  return { data: null, error: { message, code } };
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function pushAudit(state, { userId, action, entityType, entityId, details }) {
  if (!Array.isArray(state.auditLogs)) state.auditLogs = [];
  state.auditLogs.unshift({
    logId: uid('AUD'),
    at: new Date().toISOString(),
    userId: userId ?? state.session?.currentUserId ?? null,
    action,
    entityType,
    entityId: entityId ?? null,
    details: details ?? '',
  });
}

function mutate(mutator) {
  const state = loadState();
  const result = mutator(state);
  saveState(state);
  return result;
}

function getCurrentUserFromState(state) {
  const id = state.session?.currentUserId;
  if (!id) return null;
  const user = (state.users || []).find((u) => u.id === id);
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

/**
 * Demo permission gate for mock API mutations.
 * Not production security — demonstrates intended access control.
 * @returns {null|{data:null,error:object}}
 */
function requireAction(action) {
  const state = loadState();
  const user = getCurrentUserFromState(state);
  if (!user) return fail('Not authenticated', 'UNAUTHENTICATED');
  if (!can(user.role, action)) {
    return fail(`Permission denied for action: ${action}`, 'FORBIDDEN');
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* Auth                                                                       */
/* -------------------------------------------------------------------------- */

export async function login(email, password) {
  await artificialDelay();
  return mutate((state) => {
    const user = (state.users || []).find(
      (u) => u.email.toLowerCase() === String(email || '').toLowerCase()
    );
    if (!user || user.password !== password) {
      return fail('Invalid email or password', 'AUTH_FAILED');
    }
    if (user.status !== 'active') {
      return fail('User account is inactive', 'AUTH_INACTIVE');
    }
    state.session = {
      currentUserId: user.id,
      token: `demo-token-${user.id}`,
      loggedInAt: new Date().toISOString(),
    };
    pushAudit(state, {
      userId: user.id,
      action: 'login',
      entityType: 'user',
      entityId: user.id,
      details: `Login as ${user.email}`,
    });
    const { password: _pw, ...safe } = user;
    return ok({ user: safe, token: state.session.token });
  });
}

export async function logout() {
  await artificialDelay();
  return mutate((state) => {
    const userId = state.session?.currentUserId;
    state.session = { currentUserId: null, token: null };
    if (userId) {
      pushAudit(state, {
        userId,
        action: 'logout',
        entityType: 'user',
        entityId: userId,
        details: 'User logged out',
      });
    }
    return ok(true);
  });
}

export async function getCurrentUser() {
  await artificialDelay();
  const state = loadState();
  const user = getCurrentUserFromState(state);
  if (!user) return fail('Not authenticated', 'UNAUTHENTICATED');
  return ok(user);
}

/** Sync helper for React context bootstrap (no delay). */
export function getCurrentUserSync() {
  const state = loadState();
  return getCurrentUserFromState(state);
}

export function getSessionSync() {
  const state = loadState();
  return state.session || { currentUserId: null, token: null };
}

/* -------------------------------------------------------------------------- */
/* Generic CRUD factory helpers                                               */
/* -------------------------------------------------------------------------- */

function listCollection(key, filterFn) {
  const state = loadState();
  let items = state[key] || [];
  if (typeof filterFn === 'function') items = items.filter(filterFn);
  return ok(items);
}

function getById(key, idField, id) {
  const state = loadState();
  const item = (state[key] || []).find((row) => row[idField] === id);
  if (!item) return fail(`${key} item not found`, 'NOT_FOUND');
  return ok(item);
}

function createItem(key, idField, payload, actionName) {
  return mutate((state) => {
    if (!Array.isArray(state[key])) state[key] = [];
    const id = payload[idField] || uid(idField.replace(/Id$/, '').toUpperCase() || 'ID');
    const item = { ...payload, [idField]: id };
    state[key].push(item);
    pushAudit(state, {
      action: actionName || `create_${key}`,
      entityType: key,
      entityId: id,
      details: `Created ${key} ${id}`,
    });
    return ok(item);
  });
}

function updateItem(key, idField, id, patch, actionName) {
  return mutate((state) => {
    const idx = (state[key] || []).findIndex((row) => row[idField] === id);
    if (idx < 0) return fail(`${key} item not found`, 'NOT_FOUND');
    state[key][idx] = { ...state[key][idx], ...patch, [idField]: id };
    pushAudit(state, {
      action: actionName || `update_${key}`,
      entityType: key,
      entityId: id,
      details: `Updated ${key} ${id}`,
    });
    return ok(state[key][idx]);
  });
}

function deleteItem(key, idField, id, actionName) {
  return mutate((state) => {
    const before = state[key]?.length || 0;
    state[key] = (state[key] || []).filter((row) => row[idField] !== id);
    if ((state[key]?.length || 0) === before) {
      return fail(`${key} item not found`, 'NOT_FOUND');
    }
    pushAudit(state, {
      action: actionName || `delete_${key}`,
      entityType: key,
      entityId: id,
      details: `Deleted ${key} ${id}`,
    });
    return ok(true);
  });
}

/* -------------------------------------------------------------------------- */
/* Users                                                                      */
/* -------------------------------------------------------------------------- */

export async function getUsers() {
  await artificialDelay();
  const res = listCollection('users');
  if (res.error) return res;
  return ok(res.data.map(({ password, ...u }) => u));
}

export async function getUser(id) {
  await artificialDelay();
  const res = getById('users', 'id', id);
  if (res.error) return res;
  const { password, ...safe } = res.data;
  return ok(safe);
}

export async function createUser(payload) {
  await artificialDelay();
  const denied = requireAction('manage_users');
  if (denied) return denied;
  return createItem('users', 'id', {
    status: 'active',
    createdAt: new Date().toISOString(),
    password: payload.password || 'demo123',
    ...payload,
  }, 'create_user');
}

export async function updateUser(id, patch) {
  await artificialDelay();
  const denied = requireAction('manage_users');
  if (denied) return denied;
  return updateItem('users', 'id', id, patch, 'update_user');
}

export async function deleteUser(id) {
  await artificialDelay();
  const denied = requireAction('manage_users');
  if (denied) return denied;
  return deleteItem('users', 'id', id, 'delete_user');
}

/* -------------------------------------------------------------------------- */
/* Projects                                                                   */
/* -------------------------------------------------------------------------- */

export async function getProjects(filter) {
  await artificialDelay();
  return listCollection('projects', filter ? (p) => {
    if (filter.status && p.status !== filter.status) return false;
    if (filter.ownerId && p.ownerId !== filter.ownerId) return false;
    if (filter.userId && !(p.assignedUsers || []).includes(filter.userId) && p.ownerId !== filter.userId) {
      return false;
    }
    return true;
  } : undefined);
}

export async function getProject(id) {
  await artificialDelay();
  return getById('projects', 'id', id);
}

export async function createProject(payload) {
  await artificialDelay();
  const denied = requireAction('manage_projects');
  if (denied) return denied;
  return createItem('projects', 'id', {
    status: 'active',
    assignedUsers: [],
    createdAt: new Date().toISOString(),
    startDate: payload.startDate || new Date().toISOString().slice(0, 10),
    endDate: payload.endDate || null,
    protocol: payload.protocol || {
      targetRecallDays: 2,
      meals: ['Breakfast', 'Lunch', 'Snack', 'Dinner'],
      notes: 'Configurable per project',
    },
    ...payload,
    id: payload.id || `PRJ-NUT-${String(Date.now()).slice(-3)}`,
  }, 'create_project');
}

export async function updateProject(id, patch) {
  await artificialDelay();
  const denied = requireAction('manage_projects');
  if (denied) return denied;
  return updateItem('projects', 'id', id, patch, 'update_project');
}

export async function deleteProject(id) {
  await artificialDelay();
  const denied = requireAction('manage_projects');
  if (denied) return denied;
  return deleteItem('projects', 'id', id, 'delete_project');
}

/* -------------------------------------------------------------------------- */
/* Participants                                                               */
/* -------------------------------------------------------------------------- */

export async function getParticipants(filter) {
  await artificialDelay();
  return listCollection('participants', filter?.projectId
    ? (p) => p.projectId === filter.projectId
    : undefined);
}

export async function getParticipant(participantId) {
  await artificialDelay();
  return getById('participants', 'participantId', participantId);
}

export async function createParticipant(payload) {
  await artificialDelay();
  const denied = requireAction('manage_participants');
  if (denied) return denied;
  return mutate((state) => {
    if (!Array.isArray(state.participants)) state.participants = [];
    const participantId = payload.participantId;
    const projectId = payload.projectId || null;
    if (!participantId) {
      return fail('Participant ID is required', 'VALIDATION');
    }
    const duplicate = state.participants.find(
      (p) => p.participantId === participantId
    );
    if (duplicate) {
      return fail(
        `Participant ID ${participantId} already exists in project ${projectId}`,
        'DUPLICATE'
      );
    }
    const item = {
      status: 'active',
      metadata: {},
      ...payload,
      participantId,
      projectId,
    };
    state.participants.push(item);
    pushAudit(state, {
      action: 'create_participant',
      entityType: 'participants',
      entityId: participantId,
      details: projectId
        ? `Created participant ${participantId} in ${projectId}`
        : `Created individual participant ${participantId}`,
    });
    return ok(item);
  });
}

export async function updateParticipant(participantId, patch) {
  await artificialDelay();
  return updateItem('participants', 'participantId', participantId, patch, 'update_participant');
}

export async function deleteParticipant(participantId) {
  await artificialDelay();
  return deleteItem('participants', 'participantId', participantId, 'delete_participant');
}

/* -------------------------------------------------------------------------- */
/* Recalls                                                                    */
/* -------------------------------------------------------------------------- */

export async function getRecalls(filter) {
  await artificialDelay();
  return listCollection('recalls', (r) => {
    if (filter?.projectId && r.projectId !== filter.projectId) return false;
    if (filter?.participantId && r.participantId !== filter.participantId) return false;
    return true;
  });
}

export async function getRecall(recallId) {
  await artificialDelay();
  return getById('recalls', 'recallId', recallId);
}

export async function createRecall(payload) {
  await artificialDelay();
  return createItem('recalls', 'recallId', {
    status: 'draft',
    sequence: 1,
    date: new Date().toISOString().slice(0, 10),
    ...payload,
  }, 'create_recall');
}

export async function updateRecall(recallId, patch) {
  await artificialDelay();
  const completing =
    patch && (patch.status === 'complete' || patch.status === 'reviewed');
  if (!completing) {
    return updateItem('recalls', 'recallId', recallId, patch, 'update_recall');
  }

  // BRD CR-04 / Scope §2 — persist computed results when a recall is finalized.
  return mutate((state) => {
    const idx = (state.recalls || []).findIndex((r) => r.recallId === recallId);
    if (idx < 0) return fail('Recall not found', 'NOT_FOUND');
    const user = getCurrentUserFromState(state);
    const mealOrder = state.settings?.app?.defaultMealOrder || [
      'Breakfast',
      'Lunch',
      'Snack',
      'Dinner',
    ];
    const referenceVersion = state.meta?.referenceVersion || SOURCE_VERSION;
    if (!Array.isArray(state.calculationHistory)) state.calculationHistory = [];

    const recall = { ...state.recalls[idx], ...patch };
    const summary = stampCalculation(
      calculateRecallSummary(
        recall,
        state.foodEntries,
        state.foods,
        state.nutrients,
        mealOrder
      ),
      referenceVersion
    );
    const snapshot = createCalculationSnapshot({
      scopeType: 'recall',
      scopeId: recallId,
      result: summary,
      referenceVersion,
      triggeredBy: user?.id || null,
      note: 'Snapshot on recall completion',
    });
    state.calculationHistory.unshift(snapshot);
    recall.latestCalculation = snapshot;
    recall.referenceVersionUsed = referenceVersion;
    recall.needsRecalculation = false;
    recall.lastRecalculatedAt = snapshot.calculatedAt;
    state.recalls[idx] = recall;
    pushAudit(state, {
      userId: user?.id,
      action: 'complete_recall_with_snapshot',
      entityType: 'recall',
      entityId: recallId,
      details: `Marked ${patch.status}; stored calculation ${snapshot.calculationId}`,
    });
    return ok(recall);
  });
}

export async function deleteRecall(recallId) {
  await artificialDelay();
  return deleteItem('recalls', 'recallId', recallId, 'delete_recall');
}

/* -------------------------------------------------------------------------- */
/* Food entries                                                               */
/* -------------------------------------------------------------------------- */

export async function getFoodEntries(filter) {
  await artificialDelay();
  return listCollection('foodEntries', (e) => {
    if (filter?.recallId && e.recallId !== filter.recallId) return false;
    if (filter?.meal && e.meal !== filter.meal) return false;
    return true;
  });
}

export async function getFoodEntry(entryId) {
  await artificialDelay();
  return getById('foodEntries', 'entryId', entryId);
}

export async function createFoodEntry(payload) {
  await artificialDelay();
  return createItem('foodEntries', 'entryId', {
    status: 'draft',
    notes: null,
    measureId: null,
    ...payload,
  }, 'add_food_entry');
}

export async function updateFoodEntry(entryId, patch) {
  await artificialDelay();
  return updateItem('foodEntries', 'entryId', entryId, patch, 'update_food_entry');
}

export async function deleteFoodEntry(entryId) {
  await artificialDelay();
  return deleteItem('foodEntries', 'entryId', entryId, 'delete_food_entry');
}

/* -------------------------------------------------------------------------- */
/* Foods / nutrients / groups / measures                                      */
/* -------------------------------------------------------------------------- */

export async function getFoods(filter) {
  await artificialDelay();
  return listCollection('foods', (f) => {
    if (filter?.foodGroupId && f.foodGroupId !== filter.foodGroupId) return false;
    if (filter?.status && f.status !== filter.status) return false;
    if (filter?.q) {
      const q = filter.q.toLowerCase();
      const hay = [f.name, f.code, ...(f.aliases || [])].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getFood(foodId) {
  await artificialDelay();
  return getById('foods', 'foodId', foodId);
}

export async function createFood(payload) {
  await artificialDelay();
  return createItem('foods', 'foodId', {
    status: 'approved',
    source: 'In-house',
    sourceVersion: SOURCE_VERSION,
    aliases: [],
    ...payload,
  }, 'create_food');
}

export async function updateFood(foodId, patch) {
  await artificialDelay();
  return updateItem('foods', 'foodId', foodId, patch, 'update_food');
}

export async function deleteFood(foodId) {
  await artificialDelay();
  return deleteItem('foods', 'foodId', foodId, 'delete_food');
}

export async function getNutrients() {
  await artificialDelay();
  return listCollection('nutrients');
}

export async function getNutrient(code) {
  await artificialDelay();
  return getById('nutrients', 'code', code);
}

export async function updateNutrient(code, patch) {
  await artificialDelay();
  return updateItem('nutrients', 'code', code, patch, 'update_nutrient');
}

export async function getFoodGroups() {
  await artificialDelay();
  return listCollection('foodGroups');
}

export async function getFoodGroup(id) {
  await artificialDelay();
  return getById('foodGroups', 'id', id);
}

export async function updateFoodGroup(id, patch) {
  await artificialDelay();
  return updateItem('foodGroups', 'id', id, patch, 'update_food_group');
}

export async function getMeasures(filter) {
  await artificialDelay();
  return listCollection('householdMeasures', filter?.foodId
    ? (m) => m.foodId === filter.foodId
    : undefined);
}

export async function getMeasure(measureId) {
  await artificialDelay();
  return getById('householdMeasures', 'measureId', measureId);
}

export async function createMeasure(payload) {
  await artificialDelay();
  return createItem('householdMeasures', 'measureId', payload, 'create_measure');
}

export async function updateMeasure(measureId, patch) {
  await artificialDelay();
  return updateItem('householdMeasures', 'measureId', measureId, patch, 'update_measure');
}

export async function deleteMeasure(measureId) {
  await artificialDelay();
  return deleteItem('householdMeasures', 'measureId', measureId, 'delete_measure');
}

/* -------------------------------------------------------------------------- */
/* Recipes                                                                    */
/* -------------------------------------------------------------------------- */

export async function getRecipes(filter) {
  await artificialDelay();
  return listCollection('recipes', (r) => {
    if (filter?.projectId && r.projectId !== filter.projectId) return false;
    if (filter?.status && r.status !== filter.status) return false;
    return true;
  });
}

export async function getRecipe(recipeId) {
  await artificialDelay();
  return getById('recipes', 'recipeId', recipeId);
}

export async function createRecipe(payload) {
  await artificialDelay();
  return createItem('recipes', 'recipeId', {
    status: 'draft',
    ingredients: [],
    projectId: null,
    createdAt: new Date().toISOString(),
    ...payload,
  }, 'create_recipe');
}

export async function updateRecipe(recipeId, patch) {
  await artificialDelay();
  return updateItem('recipes', 'recipeId', recipeId, patch, 'update_recipe');
}

export async function deleteRecipe(recipeId) {
  await artificialDelay();
  return deleteItem('recipes', 'recipeId', recipeId, 'delete_recipe');
}

/* -------------------------------------------------------------------------- */
/* Food baskets                                                               */
/* -------------------------------------------------------------------------- */

export async function getBaskets(filter) {
  await artificialDelay();
  return listCollection('foodBaskets', filter?.projectId
    ? (b) => b.projectId === filter.projectId
    : undefined);
}

export async function getBasket(basketId) {
  await artificialDelay();
  return getById('foodBaskets', 'basketId', basketId);
}

export async function createBasket(payload) {
  await artificialDelay();
  return createItem('foodBaskets', 'basketId', {
    items: [],
    ...payload,
  }, 'create_basket');
}

export async function updateBasket(basketId, patch) {
  await artificialDelay();
  return updateItem('foodBaskets', 'basketId', basketId, patch, 'update_basket');
}

export async function deleteBasket(basketId) {
  await artificialDelay();
  return deleteItem('foodBaskets', 'basketId', basketId, 'delete_basket');
}

/* -------------------------------------------------------------------------- */
/* Approvals                                                                  */
/* -------------------------------------------------------------------------- */

export async function getApprovals(filter) {
  await artificialDelay();
  return listCollection('pendingApprovals', filter?.status
    ? (a) => a.status === filter.status
    : undefined);
}

export async function getApproval(approvalId) {
  await artificialDelay();
  return getById('pendingApprovals', 'approvalId', approvalId);
}

export async function submitFoodApproval(payload) {
  await artificialDelay();
  return mutate((state) => {
    if (!Array.isArray(state.pendingApprovals)) state.pendingApprovals = [];
    const approval = {
      approvalId: uid('APR'),
      type: 'new_food',
      proposedBy: state.session?.currentUserId || null,
      submittedAt: new Date().toISOString(),
      status: 'pending',
      payload,
    };
    state.pendingApprovals.push(approval);
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      id: uid('NTF'),
      type: 'pending_approval',
      title: 'New food awaiting approval',
      message: `${payload.name || payload.code} submitted for approval.`,
      userId: 'usr-admin-001',
      read: false,
      createdAt: new Date().toISOString(),
      link: `/approvals/${approval.approvalId}`,
    });
    pushAudit(state, {
      action: 'submit_food_approval',
      entityType: 'approval',
      entityId: approval.approvalId,
      details: `Proposed ${payload.name || payload.code}`,
    });
    return ok(approval);
  });
}

export async function approveFood(approvalId) {
  await artificialDelay();
  const denied = requireAction('approve_foods');
  if (denied) return denied;
  return mutate((state) => {
    const idx = (state.pendingApprovals || []).findIndex((a) => a.approvalId === approvalId);
    if (idx < 0) return fail('Approval not found', 'NOT_FOUND');
    const approval = state.pendingApprovals[idx];
    if (approval.status !== 'pending' && approval.status !== 'changes_requested') {
      return fail('Approval is not actionable', 'INVALID_STATE');
    }

    // Recipe publish → create reference food from recipe nutrients
    if (approval.type === 'publish_recipe') {
      const recipe = (state.recipes || []).find((r) => r.recipeId === approval.payload?.recipeId);
      if (!recipe) return fail('Recipe not found', 'NOT_FOUND');
      const foodId = uid('food');
      const nutrients = {};
      // Flatten simple per-100g estimate from ingredients for demo
      const totalRaw = (recipe.ingredients || []).reduce((s, i) => s + (Number(i.grams) || 0), 0) || 100;
      const scale = 100 / totalRaw;
      for (const ing of recipe.ingredients || []) {
        const food = (state.foods || []).find((f) => f.foodId === ing.foodId);
        if (!food?.nutrients) continue;
        const factor = ((Number(ing.grams) || 0) * scale) / 100;
        for (const [code, val] of Object.entries(food.nutrients)) {
          if (val == null || Number.isNaN(Number(val))) continue;
          nutrients[code] = (nutrients[code] || 0) + Number(val) * factor;
        }
      }
      const food = {
        foodId,
        code: approval.payload?.code || `RECIPE-${recipe.recipeId}`,
        name: approval.payload?.name || recipe.name,
        aliases: approval.payload?.aliases || [],
        foodGroupId: approval.payload?.foodGroupId || 'fg-cereals',
        source: approval.payload?.source || 'In-house recipe',
        sourceVersion: state.meta?.referenceVersion || SOURCE_VERSION,
        status: 'approved',
        fromRecipeId: recipe.recipeId,
        nutrients,
      };
      if (!Array.isArray(state.foods)) state.foods = [];
      state.foods.push(food);
      recipe.publishedAsFoodId = foodId;
      recipe.publishRequested = false;
      recipe.status = 'published';
      state.pendingApprovals[idx] = {
        ...approval,
        status: 'approved',
        resolvedAt: new Date().toISOString(),
        resolvedBy: state.session?.currentUserId || null,
        foodId,
      };
      pushAudit(state, {
        action: 'approve_recipe_publish',
        entityType: 'approval',
        entityId: approvalId,
        details: `Published recipe ${recipe.recipeId} as food ${foodId}`,
      });
      return ok({ approval: state.pendingApprovals[idx], food });
    }

    const foodId = uid('food');
    const food = {
      foodId,
      status: 'approved',
      ...approval.payload,
      sourceVersion: approval.payload?.sourceVersion || state.meta?.referenceVersion || SOURCE_VERSION,
    };
    if (!Array.isArray(state.foods)) state.foods = [];
    state.foods.push(food);
    state.pendingApprovals[idx] = {
      ...approval,
      status: 'approved',
      resolvedAt: new Date().toISOString(),
      resolvedBy: state.session?.currentUserId || null,
      foodId,
    };
    pushAudit(state, {
      action: 'approve_food',
      entityType: 'approval',
      entityId: approvalId,
      details: `Approved food ${food.name} as ${foodId}`,
    });
    return ok({ approval: state.pendingApprovals[idx], food });
  });
}

export async function requestApprovalChanges(approvalId, note = '') {
  await artificialDelay();
  const denied = requireAction('approve_foods');
  if (denied) return denied;
  return mutate((state) => {
    const idx = (state.pendingApprovals || []).findIndex((a) => a.approvalId === approvalId);
    if (idx < 0) return fail('Approval not found', 'NOT_FOUND');
    const approval = state.pendingApprovals[idx];
    if (approval.status !== 'pending') {
      return fail('Approval is not pending', 'INVALID_STATE');
    }
    state.pendingApprovals[idx] = {
      ...approval,
      status: 'changes_requested',
      requestChangesNote: note || 'Changes requested',
      resolvedAt: new Date().toISOString(),
      resolvedBy: state.session?.currentUserId || null,
    };
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      id: uid('NTF'),
      type: 'approval_changes',
      title: 'Changes requested on food proposal',
      message: note || 'Admin requested changes on your proposal.',
      userId: approval.proposedBy || null,
      read: false,
      createdAt: new Date().toISOString(),
      link: '/approvals',
    });
    pushAudit(state, {
      action: 'request_approval_changes',
      entityType: 'approval',
      entityId: approvalId,
      details: note || 'Changes requested',
    });
    return ok(state.pendingApprovals[idx]);
  });
}

export async function rejectFood(approvalId, reason = '') {
  await artificialDelay();
  const denied = requireAction('approve_foods');
  if (denied) return denied;
  return mutate((state) => {
    const idx = (state.pendingApprovals || []).findIndex((a) => a.approvalId === approvalId);
    if (idx < 0) return fail('Approval not found', 'NOT_FOUND');
    const approval = state.pendingApprovals[idx];
    if (approval.status !== 'pending' && approval.status !== 'changes_requested') {
      return fail('Approval is not actionable', 'INVALID_STATE');
    }
    if (approval.type === 'publish_recipe' && approval.payload?.recipeId) {
      const recipe = (state.recipes || []).find((r) => r.recipeId === approval.payload.recipeId);
      if (recipe) recipe.publishRequested = false;
    }
    state.pendingApprovals[idx] = {
      ...approval,
      status: 'rejected',
      resolvedAt: new Date().toISOString(),
      resolvedBy: state.session?.currentUserId || null,
      reason,
    };
    pushAudit(state, {
      action: 'reject_food',
      entityType: 'approval',
      entityId: approvalId,
      details: `Rejected food proposal: ${reason || 'no reason'}`,
    });
    return ok(state.pendingApprovals[idx]);
  });
}

/* -------------------------------------------------------------------------- */
/* Notifications / audit / versions / settings                                */
/* -------------------------------------------------------------------------- */

export async function getNotifications(filter) {
  await artificialDelay();
  return listCollection('notifications', (n) => {
    if (filter?.userId && n.userId && n.userId !== filter.userId) return false;
    if (filter?.unreadOnly && n.read) return false;
    return true;
  });
}

export async function markNotificationRead(id) {
  await artificialDelay();
  return updateItem('notifications', 'id', id, { read: true }, 'mark_notification_read');
}

export async function createNotification(payload) {
  await artificialDelay();
  return createItem('notifications', 'id', {
    read: false,
    createdAt: new Date().toISOString(),
    userId: null,
    link: null,
    ...payload,
  }, 'create_notification');
}

export async function getAuditLogs(limit = 100) {
  await artificialDelay();
  const state = loadState();
  return ok((state.auditLogs || []).slice(0, limit));
}

export async function getVersions() {
  await artificialDelay();
  return listCollection('versionHistory');
}

export async function getSettings() {
  await artificialDelay();
  const state = loadState();
  return ok(state.settings);
}

export async function updateSettings(patch) {
  await artificialDelay();
  return mutate((state) => {
    state.settings = {
      ...state.settings,
      ...patch,
      app: { ...(state.settings?.app || {}), ...(patch.app || {}) },
      dietaryRecommendations: {
        ...(state.settings?.dietaryRecommendations || {}),
        ...(patch.dietaryRecommendations || {}),
      },
      dietDiversity: {
        ...(state.settings?.dietDiversity || {}),
        ...(patch.dietDiversity || {}),
      },
    };
    pushAudit(state, {
      action: 'update_settings',
      entityType: 'settings',
      entityId: 'settings',
      details: 'Updated application settings',
    });
    return ok(state.settings);
  });
}

/**
 * Simulate a monthly reference-data refresh for version management demos.
 */
export async function simulateMonthlyRefresh() {
  await artificialDelay();
  const denied = requireAction('simulate_refresh');
  if (denied) return denied;
  return mutate((state) => {
    const now = new Date();
    const label = `${now.getUTCFullYear()}.${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const versionId = uid('VER');
    if (!Array.isArray(state.versionHistory)) state.versionHistory = [];
    const entry = {
      versionId,
      version: label,
      releasedAt: now.toISOString(),
      changelog: `Simulated monthly refresh to ${label}.`,
    };
    state.versionHistory.unshift(entry);
    if (state.meta) state.meta.referenceVersion = label;
    if (state.settings?.app) state.settings.app.referenceVersion = label;
    for (const food of state.foods || []) {
      food.sourceVersion = label;
    }
    // Flag participants / recalls affected by reference change (BRD workflow)
    let flaggedParticipants = 0;
    let flaggedRecalls = 0;
    for (const p of state.participants || []) {
      if (p.status === 'active') {
        p.flaggedAfterVersionChange = true;
        p.needsRecalculation = true;
        flaggedParticipants += 1;
      }
    }
    for (const r of state.recalls || []) {
      if (r.status === 'complete' || r.status === 'draft') {
        r.needsRecalculation = true;
        if (r.status !== 'complete') r.wipStatus = 'blocked';
        flaggedRecalls += 1;
      }
    }
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      id: uid('NTF'),
      type: 'db_change',
      title: 'Reference data updated',
      message: `Reference version advanced to ${label}. ${flaggedParticipants} participants flagged for recalculation.`,
      userId: null,
      read: false,
      createdAt: now.toISOString(),
      link: '/work-queue',
    });
    pushAudit(state, {
      action: 'reference_version_refresh',
      entityType: 'version',
      entityId: versionId,
      details: `Simulated monthly reference refresh to ${label}; flagged ${flaggedParticipants} participants, ${flaggedRecalls} recalls`,
    });
    return ok({
      version: entry,
      referenceVersion: label,
      flaggedParticipants,
      flaggedRecalls,
    });
  });
}

/**
 * Explicit recalculation that preserves historical snapshots.
 * Completed recalls are never silently overwritten — a new calculation
 * history entry is created and current result metadata is versioned.
 *
 * @param {{
 *   projectId?: string,
 *   includeCompleted?: boolean,
 *   note?: string,
 * }} options
 */
export async function recalculateWithHistory(options = {}) {
  await artificialDelay();
  const denied = requireAction('manage_versions');
  if (denied) {
    // Researchers may also request recalculation for their projects
    const alt = requireAction('manage_projects');
    if (alt) return denied;
  }

  return mutate((state) => {
    const user = getCurrentUserFromState(state);
    const includeCompleted = options.includeCompleted === true;
    const projectId = options.projectId || null;
    const mealOrder = state.settings?.app?.defaultMealOrder || [
      'Breakfast',
      'Lunch',
      'Snack',
      'Dinner',
    ];
    const referenceVersion = state.meta?.referenceVersion || SOURCE_VERSION;

    if (!Array.isArray(state.calculationHistory)) state.calculationHistory = [];

    const targets = (state.recalls || []).filter((r) => {
      if (projectId && r.projectId !== projectId) return false;
      if (r.status === 'complete' || r.status === 'reviewed') {
        return includeCompleted;
      }
      return true;
    });

    const created = [];

    for (const recall of targets) {
      const summary = stampCalculation(
        calculateRecallSummary(
          recall,
          state.foodEntries,
          state.foods,
          state.nutrients,
          mealOrder
        ),
        referenceVersion
      );

      // Preserve any previous stamped result as history before writing a new one
      if (recall.latestCalculation) {
        state.calculationHistory.unshift({
          ...recall.latestCalculation,
          supersededAt: new Date().toISOString(),
          supersededByNote: options.note || 'Superseded by explicit recalculation',
        });
      }

      const snapshot = createCalculationSnapshot({
        scopeType: 'recall',
        scopeId: recall.recallId,
        result: summary,
        referenceVersion,
        triggeredBy: user?.id || null,
        note: options.note || 'Explicit recalculation after reference-data change',
      });

      state.calculationHistory.unshift(snapshot);
      recall.latestCalculation = snapshot;
      recall.needsRecalculation = false;
      recall.lastRecalculatedAt = snapshot.calculatedAt;
      recall.referenceVersionUsed = referenceVersion;
      created.push(snapshot.calculationId);

      pushAudit(state, {
        userId: user?.id,
        action: 'recalculate_recall',
        entityType: 'recall',
        entityId: recall.recallId,
        details: `Created calculation snapshot ${snapshot.calculationId} (prior results retained in history)`,
      });
    }

    return ok({
      createdCount: created.length,
      calculationIds: created,
      includeCompleted,
      referenceVersion,
      message: includeCompleted
        ? 'New calculation versions created for selected recalls; prior results retained in history.'
        : 'Non-complete recalls recalculated; completed results were not included unless explicitly requested.',
    });
  });
}

export async function getCalculationHistory(filter = {}) {
  await artificialDelay();
  const state = loadState();
  let items = state.calculationHistory || [];
  if (filter.scopeId) items = items.filter((c) => c.scopeId === filter.scopeId);
  if (filter.scopeType) items = items.filter((c) => c.scopeType === filter.scopeType);
  if (filter.limit) items = items.slice(0, filter.limit);
  return ok(items);
}

/**
 * Dashboard aggregate stats by role.
 */
export async function getDashboardStats(role, userId) {
  await artificialDelay();
  const state = loadState();
  const projects = state.projects || [];
  const participants = state.participants || [];
  const recalls = state.recalls || [];
  const foods = state.foods || [];
  const approvals = (state.pendingApprovals || []).filter((a) => a.status === 'pending');
  const notifications = (state.notifications || []).filter((n) => !n.read);

  let visibleProjects = projects;
  if (role === 'researcher' || role === 'operator') {
    visibleProjects = projects.filter(
      (p) => p.ownerId === userId || (p.assignedUsers || []).includes(userId)
    );
  }
  const projectIds = new Set(visibleProjects.map((p) => p.id));
  const visibleParticipants = participants.filter((p) => projectIds.has(p.projectId));
  const visibleRecalls = recalls.filter((r) => projectIds.has(r.projectId));

  const stats = {
    role,
    userId,
    projectCount: visibleProjects.length,
    activeProjectCount: visibleProjects.filter((p) => p.status === 'active').length,
    participantCount: visibleParticipants.length,
    recallCount: visibleRecalls.length,
    completeRecallCount: visibleRecalls.filter((r) => r.status === 'complete').length,
    foodCount: foods.length,
    pendingApprovalCount: role === 'admin' ? approvals.length : 0,
    unreadNotificationCount: notifications.filter(
      (n) => !n.userId || n.userId === userId
    ).length,
    referenceVersion: state.meta?.referenceVersion || SOURCE_VERSION,
    demoDisclaimer: state.meta?.demoDisclaimer,
  };

  return ok(stats);
}

/** Full state snapshot (demo/debug). */
export async function getFullState() {
  await artificialDelay();
  return ok(loadState());
}

/* -------------------------------------------------------------------------- */
/* Food lists (BRD evaluation entity)                                         */
/* -------------------------------------------------------------------------- */

export async function getFoodLists(filter) {
  await artificialDelay();
  return listCollection('foodLists', (list) => {
    if (filter?.projectId && list.projectId !== filter.projectId) return false;
    if (filter?.status && list.status !== filter.status) return false;
    if (filter?.type && list.type !== filter.type) return false;
    return true;
  });
}

export async function getFoodList(listId) {
  await artificialDelay();
  return getById('foodLists', 'listId', listId);
}

export async function createFoodList(payload) {
  await artificialDelay();
  return createItem(
    'foodLists',
    'listId',
    {
      name: 'Untitled food list',
      type: 'custom',
      status: 'draft',
      items: [],
      description: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...payload,
    },
    'create_food_list'
  );
}

export async function updateFoodList(listId, patch) {
  await artificialDelay();
  return mutate((state) => {
    const idx = (state.foodLists || []).findIndex((l) => l.listId === listId);
    if (idx < 0) return fail('Food list not found', 'NOT_FOUND');
    state.foodLists[idx] = {
      ...state.foodLists[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    pushAudit(state, {
      action: 'update_food_list',
      entityType: 'food_list',
      entityId: listId,
      details: `Updated food list ${listId}`,
    });
    return ok(state.foodLists[idx]);
  });
}

export async function deleteFoodList(listId) {
  await artificialDelay();
  return deleteItem('foodLists', 'listId', listId, 'delete_food_list');
}

/**
 * Request publishing a recipe into the reference food bank.
 */
export async function requestRecipePublish(recipeId, payload = {}) {
  await artificialDelay();
  const denied = requireAction('manage_recipes');
  if (denied) {
    const alt = requireAction('propose_foods');
    if (alt) return denied;
  }
  return mutate((state) => {
    const recipe = (state.recipes || []).find((r) => r.recipeId === recipeId);
    if (!recipe) return fail('Recipe not found', 'NOT_FOUND');
    if (recipe.publishedAsFoodId) {
      return fail('Recipe already published as a reference food', 'INVALID_STATE');
    }
    const existing = (state.pendingApprovals || []).find(
      (a) =>
        a.type === 'publish_recipe' &&
        a.status === 'pending' &&
        a.payload?.recipeId === recipeId
    );
    if (existing) return fail('Publish request already pending', 'DUPLICATE');

    recipe.publishRequested = true;
    if (!Array.isArray(state.pendingApprovals)) state.pendingApprovals = [];
    const approval = {
      approvalId: uid('APR'),
      type: 'publish_recipe',
      proposedBy: state.session?.currentUserId || null,
      submittedAt: new Date().toISOString(),
      status: 'pending',
      payload: {
        recipeId,
        code: payload.code || `RECIPE-${recipeId}`,
        name: payload.name || `${recipe.name} (from recipe)`,
        aliases: payload.aliases || [],
        foodGroupId: payload.foodGroupId || 'fg-cereals',
        source: payload.source || 'In-house recipe',
        sourceVersion: state.meta?.referenceVersion || SOURCE_VERSION,
      },
    };
    state.pendingApprovals.push(approval);
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      id: uid('NTF'),
      type: 'pending_approval',
      title: 'Recipe publish awaiting approval',
      message: `${recipe.name} requested for reference publication.`,
      userId: 'usr-admin-001',
      read: false,
      createdAt: new Date().toISOString(),
      link: '/approvals',
    });
    pushAudit(state, {
      action: 'request_recipe_publish',
      entityType: 'recipe',
      entityId: recipeId,
      details: `Requested publish of ${recipe.name}`,
    });
    return ok(approval);
  });
}

/**
 * Work-in-progress monitoring queue for BRD WIP workflow.
 */
export async function getWorkQueue(filter = {}) {
  await artificialDelay();
  const state = loadState();
  const user = getCurrentUserFromState(state);
  const role = user?.role;
  const userId = user?.id;

  let projects = state.projects || [];
  if (role === 'researcher' || role === 'operator') {
    projects = projects.filter(
      (p) => p.ownerId === userId || (p.assignedUsers || []).includes(userId)
    );
  }
  const projectIds = new Set(projects.map((p) => p.id));

  const recalls = (state.recalls || [])
    .filter((r) => projectIds.has(r.projectId))
    .filter((r) => {
      if (filter.wipStatus && r.wipStatus !== filter.wipStatus) return false;
      if (filter.projectId && r.projectId !== filter.projectId) return false;
      return true;
    })
    .map((r) => {
      const entries = (state.foodEntries || []).filter((e) => e.recallId === r.recallId);
      const meals = new Set(entries.map((e) => e.meal).filter(Boolean));
      const participant = (state.participants || []).find(
        (p) => p.participantId === r.participantId
      );
      return {
        kind: 'recall',
        id: r.recallId,
        projectId: r.projectId,
        participantId: r.participantId,
        participantName: participant?.name || r.participantId,
        date: r.date,
        status: r.status,
        wipStatus: r.wipStatus || 'in_progress',
        reviewStatus: r.reviewStatus,
        needsRecalculation: r.needsRecalculation === true,
        mealCount: meals.size,
        entryCount: entries.length,
        minMealsMet: meals.size >= 2,
        flaggedParticipant: participant?.flaggedAfterVersionChange === true,
        link: `/recalls/${r.recallId}/entry`,
      };
    });

  const foodLists = (state.foodLists || [])
    .filter((l) => !l.projectId || projectIds.has(l.projectId))
    .filter((l) => l.status !== 'published')
    .map((l) => ({
      kind: 'food_list',
      id: l.listId,
      projectId: l.projectId,
      name: l.name,
      status: l.status,
      wipStatus: l.status === 'draft' ? 'draft' : 'in_progress',
      itemCount: (l.items || []).length,
      link: `/food-lists/${l.listId}`,
    }));

  const flaggedParticipants = (state.participants || [])
    .filter((p) => projectIds.has(p.projectId))
    .filter((p) => p.flaggedAfterVersionChange || p.needsRecalculation)
    .map((p) => ({
      kind: 'participant_flag',
      id: p.participantId,
      projectId: p.projectId,
      name: p.name,
      wipStatus: 'blocked',
      needsRecalculation: true,
      link: `/participants/${p.participantId}`,
    }));

  const pendingApprovals = role === 'admin'
    ? (state.pendingApprovals || [])
        .filter((a) => a.status === 'pending' || a.status === 'changes_requested')
        .map((a) => ({
          kind: 'approval',
          id: a.approvalId,
          type: a.type,
          status: a.status,
          wipStatus: a.status === 'changes_requested' ? 'needs_review' : 'in_progress',
          name: a.payload?.name || a.approvalId,
          link: '/approvals',
        }))
    : [];

  const items = [...recalls, ...foodLists, ...flaggedParticipants, ...pendingApprovals];
  const summary = {
    total: items.length,
    draft: items.filter((i) => i.wipStatus === 'draft').length,
    in_progress: items.filter((i) => i.wipStatus === 'in_progress').length,
    needs_review: items.filter((i) => i.wipStatus === 'needs_review').length,
    blocked: items.filter((i) => i.wipStatus === 'blocked').length,
    complete: items.filter((i) => i.wipStatus === 'complete').length,
    missingMinMeals: recalls.filter((r) => !r.minMealsMet && r.status !== 'complete').length,
    flaggedForRecalc: flaggedParticipants.length,
  };

  return ok({ items, summary });
}

/**
 * Clear participant flag after recalculation acknowledgment.
 */
export async function clearParticipantFlag(participantId) {
  await artificialDelay();
  return updateItem(
    'participants',
    'participantId',
    participantId,
    { flaggedAfterVersionChange: false, needsRecalculation: false },
    'clear_participant_flag'
  );
}
