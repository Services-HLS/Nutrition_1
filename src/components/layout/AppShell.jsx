import { useMemo, useState } from 'react';
import {
  AppBar,
  Badge,
  Box,
  Chip,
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
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { getRoleMeta } from '../../utils/permissions.js';
import AccessDenied from '../common/AccessDenied.jsx';

const DRAWER_WIDTH = 260;

const NAV_BY_ROLE = {
  admin: [
    { label: 'Dashboard', path: '/dashboard', icon: DashboardOutlinedIcon },
    { label: 'Start evaluation', path: '/evaluation', icon: PlaylistAddCheckOutlinedIcon },
    { label: 'Users', path: '/users', icon: GroupOutlinedIcon },
    { label: 'Foods', path: '/foods', icon: RestaurantOutlinedIcon },
    { label: 'Nutrients', path: '/nutrients', icon: ScienceOutlinedIcon },
    { label: 'Recipes', path: '/recipes', icon: MenuBookOutlinedIcon },
    { label: 'Approvals', path: '/approvals', icon: ApprovalOutlinedIcon },
    { label: 'Projects', path: '/projects', icon: FolderOutlinedIcon },
    { label: 'Analysis', path: '/analysis/nutrients', icon: ShowChartOutlinedIcon },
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
    { label: 'Work queue', path: '/work-queue', icon: WorkOutlineOutlinedIcon },
    { label: 'Bulk import', path: '/import', icon: UploadFileOutlinedIcon },
    { label: 'Exports', path: '/exports', icon: FileDownloadOutlinedIcon },
  ],
};

const MOBILE_NAV = {
  admin: ['/dashboard', '/approvals', '/projects', '/work-queue', '/exports'],
  researcher: ['/dashboard', '/food-entry', '/participants', '/analysis/nutrients', '/exports'],
  operator: ['/dashboard', '/food-entry', '/participants', '/analysis/nutrients', '/work-queue'],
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

  const roleMeta = getRoleMeta(role);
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
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, px: 2, py: 2 }}>
        <StackBrand />
        {isMobile && (
          <IconButton onClick={() => setMobileOpen(false)} aria-label="Close menu" size="small">
            <CloseIcon />
          </IconButton>
        )}
      </Box>
      <Box sx={{ px: 2, pb: 1.5 }}>
        <Typography variant="caption" color="text.secondary">
          Signed in
        </Typography>
        <Typography variant="subtitle2" noWrap>
          {currentUser?.name || 'User'}
        </Typography>
        <Chip size="small" color="secondary" label={roleMeta?.shortLabel || role} sx={{ mt: 0.75 }} />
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
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <Box className="gi-login-logo-plate gi-login-logo-plate--header">
                <img src="/tgi-header-logo.svg" alt="The George Institute for Global Health" />
              </Box>
              <Typography
                sx={{
                  fontFamily: '"Sora", sans-serif',
                  fontWeight: 700,
                  fontSize: { xs: '0.88rem', sm: '1.05rem' },
                  color: 'primary.dark',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: { xs: 'none', md: 'block' },
                }}
              >
                TGI Nutrient Lab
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
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 0.75, minWidth: 0, width: '100%' }}>
      <Box className="gi-login-logo-plate gi-login-logo-plate--sidebar">
        <img src="/tgi-header-logo.svg" alt="The George Institute for Global Health" />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontFamily: '"Sora", sans-serif',
            fontWeight: 800,
            fontSize: '0.95rem',
            color: 'primary.dark',
            lineHeight: 1.2,
          }}
        >
          TGI Nutrient Lab
        </Typography>
        <Typography variant="caption" sx={{ color: 'secondary.dark', fontWeight: 650 }} noWrap>
          Nutrition research workspace
        </Typography>
      </Box>
    </Box>
  );
}
