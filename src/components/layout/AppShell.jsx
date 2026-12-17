import { useMemo, useState } from 'react';
import {
  AppBar,
  Badge,
  Box,
  Divider,
  Drawer,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import ListAltOutlinedIcon from '@mui/icons-material/ListAltOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import ApprovalOutlinedIcon from '@mui/icons-material/ApprovalOutlined';
import PlaylistAddCheckOutlinedIcon from '@mui/icons-material/PlaylistAddCheckOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import ShoppingBasketOutlinedIcon from '@mui/icons-material/ShoppingBasketOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import StraightenOutlinedIcon from '@mui/icons-material/StraightenOutlined';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import AccessDenied from '../common/AccessDenied.jsx';

const DRAWER_WIDTH = 260;

/** Role nav aligned to BRD Users and Roles + §5 workflows. */
const NAV_BY_ROLE = {
  admin: [
    { label: 'Dashboard', path: '/dashboard', icon: DashboardOutlinedIcon },
    { label: 'Start evaluation', path: '/evaluation', icon: PlaylistAddCheckOutlinedIcon },
    { label: 'Users', path: '/users', icon: GroupOutlinedIcon },
    { label: 'Foods', path: '/foods', icon: RestaurantOutlinedIcon },
    { label: 'Nutrients', path: '/nutrients', icon: ScienceOutlinedIcon },
    { label: 'Food groups', path: '/food-groups', icon: CategoryOutlinedIcon },
    { label: 'Measures', path: '/measures', icon: StraightenOutlinedIcon },
    { label: 'Recipes', path: '/recipes', icon: MenuBookOutlinedIcon },
    { label: 'Approvals', path: '/approvals', icon: ApprovalOutlinedIcon },
    { label: 'Projects', path: '/projects', icon: FolderOutlinedIcon },
    { label: 'Analysis', path: '/analysis/nutrients', icon: ShowChartOutlinedIcon },
    { label: 'Reports', path: '/reports', icon: AssessmentOutlinedIcon },
    { label: 'Work queue', path: '/work-queue', icon: WorkOutlineOutlinedIcon },
    { label: 'Exports', path: '/exports', icon: FileDownloadOutlinedIcon },
    { label: 'Settings', path: '/settings', icon: SettingsOutlinedIcon },
  ],
  researcher: [
    { label: 'Dashboard', path: '/dashboard', icon: DashboardOutlinedIcon },
    { label: 'Start evaluation', path: '/evaluation', icon: PlaylistAddCheckOutlinedIcon },
    { label: 'Projects', path: '/projects', icon: FolderOutlinedIcon },
    { label: 'Participants', path: '/participants', icon: PersonAddAltOutlinedIcon },
    { label: 'Food intake', path: '/food-entry', icon: EditNoteOutlinedIcon },
    { label: 'Food lists', path: '/food-lists', icon: ListAltOutlinedIcon },
    { label: 'Recipes', path: '/recipes', icon: MenuBookOutlinedIcon },
    { label: 'Baskets', path: '/baskets', icon: ShoppingBasketOutlinedIcon },
    { label: 'Analysis', path: '/analysis/nutrients', icon: ShowChartOutlinedIcon },
    { label: 'Reports', path: '/reports', icon: AssessmentOutlinedIcon },
    { label: 'Bulk import', path: '/import', icon: UploadFileOutlinedIcon },
    { label: 'Work queue', path: '/work-queue', icon: WorkOutlineOutlinedIcon },
    { label: 'Exports', path: '/exports', icon: FileDownloadOutlinedIcon },
  ],
  operator: [
    { label: 'Dashboard', path: '/dashboard', icon: DashboardOutlinedIcon },
    { label: 'Start evaluation', path: '/evaluation', icon: PlaylistAddCheckOutlinedIcon },
    { label: 'Projects', path: '/projects', icon: FolderOutlinedIcon },
    { label: 'Participants', path: '/participants', icon: PersonAddAltOutlinedIcon },
    { label: 'Food intake', path: '/food-entry', icon: EditNoteOutlinedIcon },
    { label: 'Food lists', path: '/food-lists', icon: ListAltOutlinedIcon },
    { label: 'Recipes', path: '/recipes', icon: MenuBookOutlinedIcon },
    { label: 'Baskets', path: '/baskets', icon: ShoppingBasketOutlinedIcon },
    { label: 'Analysis', path: '/analysis/nutrients', icon: ShowChartOutlinedIcon },
    { label: 'Reports', path: '/reports', icon: AssessmentOutlinedIcon },
    { label: 'Bulk import', path: '/import', icon: UploadFileOutlinedIcon },
    { label: 'Work queue', path: '/work-queue', icon: WorkOutlineOutlinedIcon },
    { label: 'Exports', path: '/exports', icon: FileDownloadOutlinedIcon },
  ],
};

const MOBILE_NAV = {
  admin: ['/dashboard', '/approvals', '/projects', '/analysis/nutrients', '/exports'],
  researcher: ['/dashboard', '/food-entry', '/participants', '/analysis/nutrients', '/exports'],
  operator: ['/dashboard', '/food-entry', '/participants', '/analysis/nutrients', '/exports'],
};

function isActivePath(pathname, path) {
  if (path === '/dashboard') return pathname === '/dashboard' || pathname === '/';
  if (path === '/food-entry') {
    return pathname.startsWith('/food-entry') || pathname.includes('/entry');
  }
  if (path === '/analysis/nutrients') {
    return pathname.startsWith('/analysis');
  }
  return pathname === path || pathname.startsWith(`${path}/`);
}

export default function AppShell() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { currentUser, role, logout } = useAuth();
  const { notifications } = useData();
  const location = useLocation();
  const navigate = useNavigate();
  const [accountEl, setAccountEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [deniedPath, setDeniedPath] = useState('');

  const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.operator;
  const mobileItems = useMemo(() => {
    const paths = MOBILE_NAV[role] || MOBILE_NAV.operator;
    return paths
      .map((p) => navItems.find((i) => i.path === p))
      .filter(Boolean);
  }, [role, navItems]);

  const unread = useMemo(
    () =>
      (notifications || []).filter(
        (n) => !n.read && (!n.userId || n.userId === currentUser?.id)
      ).length,
    [notifications, currentUser]
  );

  const go = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    setAccountEl(null);
    await logout();
    navigate('/login', { replace: true });
  };

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          px: 2,
          pt: 2,
          pb: 1.5,
        }}
      >
        <StackBrand />
        {isMobile && (
          <IconButton onClick={() => setMobileOpen(false)} aria-label="Close menu" size="small">
            <CloseIcon />
          </IconButton>
        )}
      </Box>
      <Divider />
      <Box sx={{ flex: 1, overflowY: 'auto', px: 1.25, py: 1.5 }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActivePath(location.pathname, item.path);
          return (
            <button
              key={item.path}
              type="button"
              className={`gi-nav-item${active ? ' active' : ''}`}
              onClick={() => go(item.path)}
            >
              <span className="gi-nav-icon">
                <Icon sx={{ fontSize: 18 }} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default' }}>
      {isDesktop && (
        <Drawer
          variant="permanent"
          open
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            [`& .MuiDrawer-paper`]: { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          [`& .MuiDrawer-paper`]: { width: Math.min(DRAWER_WIDTH, 300) },
        }}
      >
        {drawerContent}
      </Drawer>

      <Box
        sx={{
          flex: '1 1 auto',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          width: 'auto',
          maxWidth: '100%',
        }}
      >
        <AppBar position="sticky" color="inherit">
          <Toolbar sx={{ gap: 1, px: { xs: 1.25, sm: 2 }, minHeight: { xs: 56, sm: 60 } }}>
            {isMobile && (
              <IconButton edge="start" onClick={() => setMobileOpen(true)} aria-label="Open menu">
                <MenuIcon />
              </IconButton>
            )}
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Typography
                sx={{
                  fontFamily: '"Sora", sans-serif',
                  fontWeight: 800,
                  fontSize: { xs: '0.92rem', sm: '1.08rem' },
                  color: 'primary.dark',
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                TGI Nutrient Lab
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: 'secondary.dark',
                  fontWeight: 650,
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: { xs: 'none', sm: 'block' },
                }}
              >
                Nutrition research workspace
              </Typography>
            </Box>
            <Tooltip title="Notifications">
              <IconButton onClick={() => navigate('/notifications')} size="small">
                <Badge badgeContent={unread} color="secondary" max={99}>
                  <NotificationsOutlinedIcon />
                </Badge>
              </IconButton>
            </Tooltip>
            <Tooltip title={currentUser?.name || 'Account'}>
              <IconButton onClick={(e) => setAccountEl(e.currentTarget)} size="small">
                <AccountCircleOutlinedIcon />
              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={accountEl}
              open={Boolean(accountEl)}
              onClose={() => setAccountEl(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <MenuItem disabled sx={{ opacity: 1, whiteSpace: 'normal' }}>
                <Box>
                  <Typography variant="subtitle2">{currentUser?.name}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {currentUser?.email}
                  </Typography>
                </Box>
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setAccountEl(null);
                  if (role !== 'admin') {
                    setDeniedPath('/settings');
                    return;
                  }
                  navigate('/settings');
                }}
              >
                Settings
              </MenuItem>
              <MenuItem onClick={handleLogout}>Sign out</MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1, minWidth: 0, width: '100%' }}>
          <Box className="page-content">
            <Outlet />
          </Box>
        </Box>

        {isMobile && (
          <Box
            className="gi-mobile-bottom"
            sx={{
              bgcolor: '#fff',
              borderTop: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 -4px 16px rgba(38,21,59,0.06)',
            }}
          >
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))`,
                px: 0.25,
              }}
            >
              {mobileItems.map((item) => {
                const Icon = item.icon;
                const active = isActivePath(location.pathname, item.path);
                const shortLabel = item.label
                  .replace('Start evaluation', 'Evaluate')
                  .replace('Food intake', 'Intake')
                  .replace('Work queue', 'Queue')
                  .replace('Bulk import', 'Import')
                  .replace('Nutrient Analysis', 'Analysis')
                  .split(' ')[0];
                return (
                  <Box
                    key={item.path}
                    component="button"
                    type="button"
                    onClick={() => go(item.path)}
                    sx={{
                      border: 0,
                      bgcolor: active ? 'success.light' : 'transparent',
                      color: active ? 'secondary.dark' : 'text.secondary',
                      py: 0.85,
                      px: 0.35,
                      minHeight: 56,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.2,
                      cursor: 'pointer',
                      minWidth: 0,
                      WebkitTapHighlightColor: 'transparent',
                    }}
                  >
                    <Icon sx={{ fontSize: 22 }} />
                    <Typography
                      sx={{
                        fontSize: '0.6rem',
                        fontWeight: 700,
                        lineHeight: 1.15,
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        px: 0.15,
                      }}
                    >
                      {shortLabel}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Box>
      <AccessDenied
        pathname={deniedPath || '/settings'}
        open={Boolean(deniedPath)}
        onClose={() => setDeniedPath('')}
      />
    </Box>
  );
}

function StackBrand() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', minWidth: 0, width: '100%' }}>
      <Box className="gi-login-logo-plate gi-login-logo-plate--sidebar">
        <img src="/tgi-header-logo.svg" alt="The George Institute for Global Health" />
      </Box>
    </Box>
  );
}
