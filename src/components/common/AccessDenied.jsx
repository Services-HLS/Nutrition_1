import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleMeta } from '../../utils/permissions.js';

const SCREEN_REASONS = [
  { match: /^\/users/, text: 'User accounts can be managed only by a system administrator.' },
  { match: /^\/roles/, text: 'Role definitions are available only to a system administrator.' },
  { match: /^\/food-groups/, text: 'Food group maintenance is available only to a system administrator.' },
  { match: /^\/measures/, text: 'Household measure maintenance is available only to a system administrator.' },
  { match: /^\/approvals/, text: 'Approvals are available only to a system administrator.' },
  { match: /^\/versions/, text: 'Database version management is available only to a system administrator.' },
  { match: /^\/audit-logs/, text: 'Audit logs are available only to a system administrator.' },
  { match: /^\/settings/, text: 'Application settings are available only to a system administrator.' },
  { match: /^\/recipes/, text: 'Recipe screens are available to administrators, researchers, and data entry operators.' },
  { match: /^\/baskets/, text: 'Food basket screens are available to administrators, researchers, and data entry operators.' },
  { match: /^\/reports/, text: 'Reports are available to signed-in nutrition staff.' },
  { match: /^\/analysis/, text: 'Analysis screens are available to administrators, researchers, and data entry operators.' },
];

export function reasonForPath(pathname, role) {
  const found = SCREEN_REASONS.find((item) => item.match.test(pathname || ''));
  const roleName = getRoleMeta(role)?.title || role || 'this role';
  if (found) return `${found.text} You are signed in as ${roleName}.`;
  return `This screen is not available for ${roleName}. Ask an administrator if you need access.`;
}

export default function AccessDenied({ pathname, open = true, onClose }) {
  const navigate = useNavigate();
  const { role } = useAuth();
  const message = reasonForPath(pathname, role);

  const close = onClose || (() => navigate('/dashboard'));

  const dialog = (
      <Dialog open={open} onClose={close} fullWidth maxWidth="xs">
        <DialogTitle>Screen unavailable</DialogTitle>
        <DialogContent>
          <Typography sx={{ mt: 1.5 }}>{message}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>{onClose ? 'Stay here' : 'Close'}</Button>
          <Button
            variant="contained"
            onClick={() => {
              if (onClose) onClose();
              navigate('/dashboard');
            }}
          >
            Go to dashboard
          </Button>
        </DialogActions>
      </Dialog>
  );

  if (onClose) return dialog;

  return (
    <Box sx={{ maxWidth: 720, width: '100%', minWidth: 0 }}>
      <Alert severity="warning" sx={{ mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
          This screen is unavailable
        </Typography>
        <Typography variant="body2">{message}</Typography>
      </Alert>
      <Button variant="contained" onClick={() => navigate('/dashboard')}>
        Back to dashboard
      </Button>
      {dialog}
    </Box>
  );
}
