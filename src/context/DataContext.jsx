import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { loadState, resetToSeed } from '../services/storage.js';
import * as api from '../services/api.js';

const DataContext = createContext(null);

function snapshotFromState(state) {
  return {
    projects: state.projects || [],
    participants: state.participants || [],
    recalls: state.recalls || [],
    foodEntries: state.foodEntries || [],
    foods: state.foods || [],
    nutrients: state.nutrients || [],
    foodGroups: state.foodGroups || [],
    measures: state.householdMeasures || [],
    recipes: state.recipes || [],
    baskets: state.foodBaskets || [],
    foodLists: state.foodLists || [],
    approvals: state.pendingApprovals || [],
    notifications: state.notifications || [],
    auditLogs: state.auditLogs || [],
    versions: state.versionHistory || [],
    calculationHistory: state.calculationHistory || [],
    settings: state.settings || {},
    users: (state.users || []).map(({ password, ...u }) => u),
    meta: state.meta || {},
    session: state.session || {},
  };
}

export function DataProvider({ children }) {
  const [state, setState] = useState(() => loadState());
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    setState(loadState());
  }, []);

  const updateState = useCallback((mutator) => {
    const current = loadState();
    const next = mutator(current) || current;
    // Mutators used with api already save; this path supports local edits
    setState({ ...next });
  }, []);

  const resetDemoData = useCallback(() => {
    const seeded = resetToSeed();
    setState(seeded);
    return seeded;
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const withRefresh = useCallback(
    async (fn) => {
      setLoading(true);
      try {
        const result = await fn();
        refresh();
        return result;
      } finally {
        setLoading(false);
      }
    },
    [refresh]
  );

  const collections = useMemo(() => snapshotFromState(state), [state]);

  const value = useMemo(
    () => ({
      ...collections,
      state,
      loading,
      refresh,
      updateState,
      resetDemoData,

      // Auth helpers already live in AuthContext; expose API wrappers here
      getDashboardStats: (role, userId) => api.getDashboardStats(role, userId),

      // Users
      createUser: (payload) => withRefresh(() => api.createUser(payload)),
      updateUser: (id, patch) => withRefresh(() => api.updateUser(id, patch)),
      deleteUser: (id) => withRefresh(() => api.deleteUser(id)),

      // Projects
      createProject: (payload) => withRefresh(() => api.createProject(payload)),
      updateProject: (id, patch) => withRefresh(() => api.updateProject(id, patch)),
      deleteProject: (id) => withRefresh(() => api.deleteProject(id)),

      // Participants
      createParticipant: (payload) => withRefresh(() => api.createParticipant(payload)),
      updateParticipant: (id, patch) => withRefresh(() => api.updateParticipant(id, patch)),
      deleteParticipant: (id) => withRefresh(() => api.deleteParticipant(id)),

      // Recalls
      createRecall: (payload) => withRefresh(() => api.createRecall(payload)),
      updateRecall: (id, patch) => withRefresh(() => api.updateRecall(id, patch)),
      deleteRecall: (id) => withRefresh(() => api.deleteRecall(id)),

      // Food entries
      createFoodEntry: (payload) => withRefresh(() => api.createFoodEntry(payload)),
      updateFoodEntry: (id, patch) => withRefresh(() => api.updateFoodEntry(id, patch)),
      deleteFoodEntry: (id) => withRefresh(() => api.deleteFoodEntry(id)),

      // Foods
      createFood: (payload) => withRefresh(() => api.createFood(payload)),
      updateFood: (id, patch) => withRefresh(() => api.updateFood(id, patch)),
      deleteFood: (id) => withRefresh(() => api.deleteFood(id)),

      // Nutrients / groups / measures
      updateNutrient: (code, patch) => withRefresh(() => api.updateNutrient(code, patch)),
      updateFoodGroup: (id, patch) => withRefresh(() => api.updateFoodGroup(id, patch)),
      createMeasure: (payload) => withRefresh(() => api.createMeasure(payload)),
      updateMeasure: (id, patch) => withRefresh(() => api.updateMeasure(id, patch)),
      deleteMeasure: (id) => withRefresh(() => api.deleteMeasure(id)),

      // Recipes
      createRecipe: (payload) => withRefresh(() => api.createRecipe(payload)),
      updateRecipe: (id, patch) => withRefresh(() => api.updateRecipe(id, patch)),
      deleteRecipe: (id) => withRefresh(() => api.deleteRecipe(id)),

      // Baskets
      createBasket: (payload) => withRefresh(() => api.createBasket(payload)),
      updateBasket: (id, patch) => withRefresh(() => api.updateBasket(id, patch)),
      deleteBasket: (id) => withRefresh(() => api.deleteBasket(id)),

      // Approvals
      submitFoodApproval: (payload) => withRefresh(() => api.submitFoodApproval(payload)),
      approveFood: (id) => withRefresh(() => api.approveFood(id)),
      rejectFood: (id, reason) => withRefresh(() => api.rejectFood(id, reason)),
      requestApprovalChanges: (id, note) =>
        withRefresh(() => api.requestApprovalChanges(id, note)),
      requestRecipePublish: (id, payload) =>
        withRefresh(() => api.requestRecipePublish(id, payload)),

      // Food lists
      createFoodList: (payload) => withRefresh(() => api.createFoodList(payload)),
      updateFoodList: (id, patch) => withRefresh(() => api.updateFoodList(id, patch)),
      deleteFoodList: (id) => withRefresh(() => api.deleteFoodList(id)),

      // Notifications / settings / versions
      markNotificationRead: (id) => withRefresh(() => api.markNotificationRead(id)),
      updateSettings: (patch) => withRefresh(() => api.updateSettings(patch)),
      simulateMonthlyRefresh: () => withRefresh(() => api.simulateMonthlyRefresh()),
      recalculateWithHistory: (options) =>
        withRefresh(() => api.recalculateWithHistory(options)),
      clearParticipantFlag: (id) => withRefresh(() => api.clearParticipantFlag(id)),
      getWorkQueue: (filter) => api.getWorkQueue(filter),
    }),
    [collections, state, loading, refresh, updateState, resetDemoData, withRefresh]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used within DataProvider');
  }
  return ctx;
}

export default DataContext;
