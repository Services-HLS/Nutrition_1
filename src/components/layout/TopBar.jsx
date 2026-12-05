import { useMemo, useState } from 'react';
import {
  AppBar,
  Badge,
  Box,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';

const ROLE_COLORS = {
  admin: 'primary',
  researcher: 'secondary',
  operator: 'default',
};

/**
 * @param {{
 *   onMenuClick: () => void,
 *   sidebarCollapsed: boolean,
 *   onToggleCollapse: () => void,
 *   isMobile: boolean,
 * }} props
 */
export default function TopBar({
  onMenuClick,
  sidebarCollapsed,
  onToggleCollapse,
  isMobile,
}) {
  const { currentUser, role, logout } = useAuth();
  const { notifications } = useData();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);

  const unread = useMemo(
    () =>
      (notifications || []).filter(
        (n) => !n.read && (!n.userId || n.userId === currentUser?.id)
      ).length,
    [notifications, currentUser]
  );

  const handleLogout = async () => {
    setAnchorEl(null);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
      <Toolbar sx={{ gap: { xs: 0.5, sm: 1 }, minHeight: { xs: 56, sm: 64 }, px: { xs: 1, sm: 2 } }}>
        {isMobile ? (
          <IconButton edge="start" color="inherit" onClick={onMenuClick} aria-label="Open menu">
            <MenuIcon />
          </IconButton>
        ) : (
          <IconButton
            edge="start"
            color="inherit"
            onClick={onToggleCollapse}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </IconButton>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexGrow: 1, minWidth: 0 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: 1,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.875rem',
              flexShrink: 0,
            }}
          >
            NC
          </Box>
          <Typography
            variant="h6"
            noWrap
            sx={{
              fontWeight: 700,
              color: 'primary.main',
              fontSize: { xs: '0.95rem', sm: '1.15rem' },
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            Nutrient Calculator
          </Typography>
        </Box>

        {role && (
          <Chip
            size="small"
            label={role.toUpperCase()}
            color={ROLE_COLORS[role] || 'default'}
            variant={role === 'operator' ? 'outlined' : 'filled'}
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              fontWeight: 600,
              flexShrink: 0,
              maxWidth: 120,
            }}
          />
        )}

        <Tooltip title="Notifications">
          <IconButton color="inherit" onClick={() => navigate('/notifications')} aria-label="Notifications">
            <Badge badgeContent={unread} color="secondary" max={99}>
              <NotificationsOutlinedIcon />
            </Badge>
          </IconButton>
        </Tooltip>

        <Tooltip title={currentUser?.name || 'Account'}>
          <IconButton
            color="inherit"
            onClick={(e) => setAnchorEl(e.currentTarget)}
            aria-label="User menu"
          >
            <AccountCircleOutlinedIcon />
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <MenuItem disabled sx={{ opacity: 1, flexDirection: 'column', alignItems: 'flex-start' }}>
            <Typography variant="subtitle2">{currentUser?.name}</Typography>
            <Typography variant="caption" color="text.secondary">
              {currentUser?.email}
            </Typography>
          </MenuItem>
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              navigate('/settings');
            }}
          >
            Settings
          </MenuItem>
          <MenuItem onClick={handleLogout}>Sign out</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
