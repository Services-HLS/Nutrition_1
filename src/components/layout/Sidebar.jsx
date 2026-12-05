import {
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import { NavLink, useLocation } from 'react-router-dom';
import { getNavForRole } from './navConfig.js';

/**
 * @param {{
 *   role: string | null,
 *   collapsed?: boolean,
 *   onNavigate?: () => void,
 * }} props
 */
export default function Sidebar({ role, collapsed = false, onNavigate }) {
  const location = useLocation();
  const items = getNavForRole(role);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar
        sx={{
          px: collapsed ? 1 : 2,
          minHeight: { xs: 64 },
          gap: 1,
        }}
      >
        {!collapsed && (
          <Typography
            variant="subtitle2"
            sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: '0.06em' }}
          >
            NAVIGATION
          </Typography>
        )}
      </Toolbar>
      <Divider />
      <List sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        {items.map((item) => {
          const Icon = item.icon;
          const selected =
            location.pathname === item.path ||
            (item.path !== '/dashboard' && location.pathname.startsWith(item.path));

          return (
            <ListItemButton
              key={item.path + item.label}
              component={NavLink}
              to={item.path}
              selected={selected}
              onClick={onNavigate}
              sx={{
                justifyContent: collapsed ? 'center' : 'flex-start',
                px: collapsed ? 1 : 2,
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed ? 0 : 40,
                  color: selected ? 'primary.main' : 'text.secondary',
                  justifyContent: 'center',
                }}
              >
                <Icon fontSize="small" />
              </ListItemIcon>
              {!collapsed && (
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: selected ? 600 : 500,
                    noWrap: true,
                    title: item.label,
                  }}
                  sx={{ minWidth: 0 }}
                />
              )}
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}
