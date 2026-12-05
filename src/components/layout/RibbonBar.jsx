import { Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

/**
 * DietCal-style icon ribbon under module tabs.
 * @param {{ groups: Array<{ id: string, label: string, items: Array }>, pathname: string }} props
 */
export default function RibbonBar({ groups = [], pathname }) {
  const navigate = useNavigate();

  const isActive = (item) => {
    if (item.path === '/dashboard') return pathname === '/dashboard' || pathname === '/';
    if (item.path === '/food-entry') {
      return pathname.startsWith('/food-entry') || pathname.includes('/entry');
    }
    return pathname === item.path || pathname.startsWith(`${item.path}/`);
  };

  return (
    <Box className="dc-ribbon" role="toolbar" aria-label="Module tools">
      {groups.map((group) => (
        <Box key={group.id} className="dc-ribbon-group">
          {groups.length > 1 && (
            <Typography className="dc-ribbon-group-label" component="div">
              {group.label}
            </Typography>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <button
                key={`${item.path}-${item.label}`}
                type="button"
                className={`dc-ribbon-item${active ? ' active' : ''}`}
                onClick={() => navigate(item.path)}
                title={item.label}
              >
                <span className="dc-ribbon-icon">
                  <Icon sx={{ fontSize: 22 }} />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </Box>
      ))}
    </Box>
  );
}
