import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import SpaOutlinedIcon from '@mui/icons-material/SpaOutlined';
import StraightenOutlinedIcon from '@mui/icons-material/StraightenOutlined';
import SoupKitchenOutlinedIcon from '@mui/icons-material/SoupKitchenOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import GradientOutlinedIcon from '@mui/icons-material/GradientOutlined';
import Diversity2OutlinedIcon from '@mui/icons-material/Diversity2Outlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import ApprovalOutlinedIcon from '@mui/icons-material/ApprovalOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import ShoppingBasketOutlinedIcon from '@mui/icons-material/ShoppingBasketOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import PlaylistAddCheckOutlinedIcon from '@mui/icons-material/PlaylistAddCheckOutlined';
import ListAltOutlinedIcon from '@mui/icons-material/ListAltOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';

/**
 * DietCal-style module tabs with ribbon groups.
 * `roles` limits visibility; omit = all authenticated roles.
 */
export const MODULE_TABS = [
  {
    id: 'data-bank',
    label: 'Data Bank',
    match: [
      '/nutrients',
      '/foods',
      '/food-groups',
      '/measures',
      '/recipes',
      '/approvals',
      '/versions',
    ],
    groups: [
      {
        id: 'reference',
        label: 'Reference',
        items: [
          {
            label: 'Nutrients',
            path: '/nutrients',
            icon: ScienceOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Food Items',
            path: '/foods',
            icon: RestaurantOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Food Groups',
            path: '/food-groups',
            icon: CategoryOutlinedIcon,
            roles: ['admin'],
          },
          {
            label: 'Nutritive Values',
            path: '/foods',
            icon: SpaOutlinedIcon,
            key: 'nutritive',
            roles: ['admin', 'researcher'],
          },
          {
            label: 'Size Measure',
            path: '/measures',
            icon: StraightenOutlinedIcon,
            roles: ['admin'],
          },
          {
            label: 'Katori Measure',
            path: '/measures',
            icon: SoupKitchenOutlinedIcon,
            key: 'katori',
            roles: ['admin'],
          },
          {
            label: 'Spoons / Scoops',
            path: '/measures',
            icon: StraightenOutlinedIcon,
            key: 'spoons',
            roles: ['admin'],
          },
          {
            label: 'Regional Names',
            path: '/foods',
            icon: PublicOutlinedIcon,
            key: 'regional',
            roles: ['admin', 'researcher'],
          },
          {
            label: 'Add Recipe',
            path: '/recipes',
            icon: MenuBookOutlinedIcon,
            roles: ['admin', 'researcher'],
          },
        ],
      },
    ],
  },
  {
    id: 'diet-analysis',
    label: 'Diet Analysis',
    match: [
      '/dashboard',
      '/evaluation',
      '/food-entry',
      '/recalls',
      '/participants',
      '/projects',
      '/food-lists',
      '/work-queue',
      '/analysis',
      '/reports',
      '/import',
    ],
    groups: [
      {
        id: 'regular',
        label: 'For Regular Use',
        items: [
          {
            label: 'Nutrient Calculator',
            path: '/dashboard',
            icon: CalculateOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Start Evaluation',
            path: '/evaluation',
            icon: PlaylistAddCheckOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
        ],
      },
      {
        id: 'research',
        label: 'For Research Use',
        items: [
          {
            label: 'Add / Edit Subject',
            path: '/participants',
            icon: PersonAddAltOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Add / Edit Food Intake',
            path: '/food-entry',
            icon: EditNoteOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Projects',
            path: '/projects',
            icon: FolderOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Dietary Recalls',
            path: '/recalls',
            icon: AssignmentOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Food Lists',
            path: '/food-lists',
            icon: ListAltOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Work Queue',
            path: '/work-queue',
            icon: WorkOutlineOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Bulk Import',
            path: '/import',
            icon: UploadFileOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
        ],
      },
      {
        id: 'reports',
        label: 'Analysis Report',
        items: [
          {
            label: 'By Nutrient Intake',
            path: '/analysis/nutrients',
            icon: ShowChartOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'By Food Group',
            path: '/analysis/food-groups',
            icon: BarChartOutlinedIcon,
            roles: ['admin', 'researcher'],
          },
          {
            label: 'Diet Diversity',
            path: '/analysis/diversity',
            icon: Diversity2OutlinedIcon,
            roles: ['admin', 'researcher'],
          },
          {
            label: 'Nutrient Gradient',
            path: '/reports',
            icon: GradientOutlinedIcon,
            roles: ['admin', 'researcher'],
          },
          {
            label: 'Reports',
            path: '/reports',
            icon: AssessmentOutlinedIcon,
            key: 'reports',
            roles: ['admin', 'researcher'],
          },
        ],
      },
    ],
  },
  {
    id: 'utilities',
    label: 'Utilities',
    match: [
      '/exports',
      '/settings',
      '/notifications',
      '/users',
      '/roles',
      '/audit-logs',
      '/baskets',
    ],
    groups: [
      {
        id: 'tools',
        label: 'Tools',
        items: [
          {
            label: 'Exports',
            path: '/exports',
            icon: FileDownloadOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Food Baskets',
            path: '/baskets',
            icon: ShoppingBasketOutlinedIcon,
            roles: ['admin', 'researcher'],
          },
          {
            label: 'Notifications',
            path: '/notifications',
            icon: NotificationsOutlinedIcon,
            roles: ['admin', 'researcher', 'operator'],
          },
          {
            label: 'Settings',
            path: '/settings',
            icon: SettingsOutlinedIcon,
            roles: ['admin'],
          },
        ],
      },
      {
        id: 'admin',
        label: 'Administration',
        items: [
          {
            label: 'Users',
            path: '/users',
            icon: PeopleOutlinedIcon,
            roles: ['admin'],
          },
          {
            label: 'Roles',
            path: '/roles',
            icon: AdminPanelSettingsOutlinedIcon,
            roles: ['admin'],
          },
          {
            label: 'Approvals',
            path: '/approvals',
            icon: ApprovalOutlinedIcon,
            roles: ['admin'],
          },
          {
            label: 'Versions',
            path: '/versions',
            icon: HistoryOutlinedIcon,
            roles: ['admin'],
          },
          {
            label: 'Audit Logs',
            path: '/audit-logs',
            icon: FactCheckOutlinedIcon,
            roles: ['admin'],
          },
        ],
      },
    ],
  },
];

function itemVisibleToRole(item, role) {
  if (!item.roles || item.roles.length === 0) return true;
  if (!role) return false;
  return item.roles.includes(role);
}

export function getTabsForRole(role) {
  return MODULE_TABS.filter((tab) =>
    tab.groups.some((g) => g.items.some((item) => itemVisibleToRole(item, role)))
  );
}

export function getNavForRole(role) {
  const all = [];
  const seen = new Set();
  for (const tab of MODULE_TABS) {
    for (const group of tab.groups) {
      for (const item of group.items) {
        if (!itemVisibleToRole(item, role)) continue;
        const key = `${item.path}::${item.label}`;
        if (seen.has(key)) continue;
        seen.add(key);
        all.push(item);
      }
    }
  }
  if (!all.some((i) => i.path === '/dashboard')) {
    all.unshift({
      label: 'Dashboard',
      path: '/dashboard',
      icon: DashboardOutlinedIcon,
      roles: ['admin', 'researcher', 'operator'],
    });
  }
  return all;
}

export function resolveActiveTab(pathname, role) {
  const tabs = getTabsForRole(role);
  for (const tab of tabs) {
    if (tab.match.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      return tab.id;
    }
  }
  return tabs[0]?.id || 'diet-analysis';
}

export function getRibbonForTab(tabId, role) {
  const tab = MODULE_TABS.find((t) => t.id === tabId) || MODULE_TABS[1];
  return tab.groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => itemVisibleToRole(item, role)),
    }))
    .filter((g) => g.items.length > 0);
}

export const ROUTE_TITLES = {
  '/dashboard': 'Nutrient Calculator',
  '/users': 'Users',
  '/roles': 'Roles',
  '/foods': 'Food Items',
  '/nutrients': 'Nutrients',
  '/food-groups': 'Food Groups',
  '/measures': 'Size Measure',
  '/approvals': 'Pending Approvals',
  '/recipes': 'Recipes',
  '/versions': 'Version Management',
  '/audit-logs': 'Audit Logs',
  '/settings': 'Settings',
  '/notifications': 'Notifications',
  '/projects': 'Projects',
  '/participants': 'Add / Edit Subject',
  '/recalls': 'Dietary Recalls',
  '/food-entry': 'Add / Edit Food Intake',
  '/evaluation': 'Start Evaluation',
  '/food-lists': 'Food Lists',
  '/work-queue': 'Work Queue',
  '/baskets': 'Food Baskets',
  '/import': 'Bulk Import',
  '/analysis': 'Analysis',
  '/analysis/nutrients': 'By Nutrient Intake',
  '/analysis/food-groups': 'By Food Group',
  '/analysis/diversity': 'Diet Diversity',
  '/reports': 'Reports',
  '/exports': 'Exports',
};

export function resolveBreadcrumbs(pathname) {
  const crumbs = [{ label: 'Home', to: '/dashboard' }];
  const parts = pathname.split('/').filter(Boolean);
  let acc = '';
  for (const part of parts) {
    acc += `/${part}`;
    const title = ROUTE_TITLES[acc];
    if (title) {
      crumbs.push({ label: title, to: acc });
    } else if (/^[A-Za-z0-9_-]+$/.test(part)) {
      crumbs.push({ label: part });
    }
  }
  return crumbs;
}
