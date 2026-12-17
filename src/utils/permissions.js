/**
 * Role → action permission matrix.
 *
 * Roles:
 * - admin      → System Administrator
 * - researcher → Project Manager / Researcher
 * - operator   → Data Entry Operator
 */

export const ROLE_META = {
  admin: {
    key: 'admin',
    title: 'System Administrator',
    shortLabel: 'Admin',
    email: 'admin@nutrient.demo',
    responsibilities: [
      'Manage users and roles',
      'Manage reference foods and nutrient database',
      'Manage food groups and household measures',
      'Approve, reject, or request changes on food / recipe publish submissions',
      'Manage database versions and audit logs',
      'Monitor work queue and flagged recalculations',
      'Configure application settings',
    ],
  },
  researcher: {
    key: 'researcher',
    title: 'Project Manager / Researcher',
    shortLabel: 'Researcher',
    email: 'researcher@nutrient.demo',
    responsibilities: [
      'Create and manage research projects',
      'Assign team members and operators',
      'Register participants with activity / reproductive profile',
      'Run evaluation wizard, food lists, recalls, recipes and baskets',
      'Request recipe publish to reference foods',
      'View nutrient and food-group analysis',
      'Generate Class A (original inputs) / Class B (analysed results) exports and adequacy reports',
    ],
  },
  operator: {
    key: 'operator',
    title: 'Data Entry Operator',
    shortLabel: 'Operator',
    email: 'operator@nutrient.demo',
    responsibilities: [
      'Access assigned projects only',
      'Register and manage participants as permitted',
      'Enter dietary recalls with quantity + unit and dish description',
      'Use food lists and evaluation wizard for assigned work',
      'Perform bulk imports with column mapping',
      'Track work-queue items and meal-coverage rules',
      'Export data according to permissions',
    ],
  },
};

const MATRIX = {
  admin: new Set([
    'view_dashboard',
    'manage_users',
    'manage_projects',
    'view_all_projects',
    'manage_participants',
    'manage_recalls',
    'enter_foods',
    'manage_foods',
    'propose_foods',
    'approve_foods',
    'manage_nutrients',
    'manage_food_groups',
    'manage_measures',
    'manage_recipes',
    'manage_baskets',
    'import_data',
    'export_data',
    'view_analysis',
    'view_reports',
    'view_audit_logs',
    'manage_versions',
    'simulate_refresh',
    'manage_settings',
    'view_notifications',
    'reset_demo_data',
  ]),
  researcher: new Set([
    'view_dashboard',
    'manage_projects',
    'view_assigned_projects',
    'manage_participants',
    'manage_recalls',
    'enter_foods',
    'propose_foods',
    'manage_recipes',
    'manage_baskets',
    'import_data',
    'export_data',
    'view_analysis',
    'view_reports',
    'view_foods',
    'view_nutrients',
    'view_notifications',
  ]),
  operator: new Set([
    'view_dashboard',
    'view_assigned_projects',
    'manage_participants',
    'manage_recalls',
    'enter_foods',
    'propose_foods',
    'manage_recipes',
    'manage_baskets',
    'import_data',
    'export_data',
    'view_analysis',
    'view_reports',
    'view_foods',
    'view_nutrients',
    'view_notifications',
  ]),
};

/**
 * @param {string} role
 * @param {string} action
 */
export function can(role, action) {
  if (!role || !action) return false;
  const allowed = MATRIX[role];
  if (!allowed) return false;
  return allowed.has(action);
}

/**
 * @param {string} role
 * @returns {string[]}
 */
export function listActions(role) {
  const allowed = MATRIX[role];
  return allowed ? Array.from(allowed).sort() : [];
}

export function getRoleMeta(role) {
  return ROLE_META[role] || null;
}

export const ROLES = ['admin', 'researcher', 'operator'];

export const PERMISSION_MATRIX = MATRIX;

export const DEMO_PASSWORD = 'demo123';
