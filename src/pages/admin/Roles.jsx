import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { can, getRoleMeta, PERMISSION_MATRIX, ROLES } from '../../utils/permissions.js';
import BackButton from '../../components/common/BackButton.jsx';


const DEFAULT_LABELS = {
  view_dashboard: 'View dashboard',
  manage_users: 'Manage users',
  manage_projects: 'Manage projects',
  view_all_projects: 'View all projects',
  view_assigned_projects: 'View assigned projects',
  manage_participants: 'Manage participants',
  manage_recalls: 'Manage recalls',
  enter_foods: 'Enter foods on recalls',
  manage_foods: 'Manage food database',
  propose_foods: 'Propose new foods',
  approve_foods: 'Approve foods',
  manage_nutrients: 'Manage nutrients',
  manage_food_groups: 'Manage food groups',
  manage_measures: 'Manage household measures',
  manage_recipes: 'Manage recipes',
  manage_baskets: 'Manage food baskets',
  import_data: 'Import data',
  export_data: 'Export data',
  view_analysis: 'View analysis / validation',
  view_reports: 'View reports',
  view_foods: 'View food catalogue',
  view_nutrients: 'View nutrient catalogue',
  view_audit_logs: 'View audit logs',
  manage_versions: 'Manage versions',
  simulate_refresh: 'Simulate reference refresh',
  manage_settings: 'Manage settings',
  view_notifications: 'View notifications',
  reset_demo_data: 'Reset demo data',
};

export default function Roles() {
  const { currentUser, role } = useAuth();
  useData();

  const [labels, setLabels] = useState(() => {
    try {
      const stored = localStorage.getItem('nutrient_role_labels');
      return stored ? { ...DEFAULT_LABELS, ...JSON.parse(stored) } : { ...DEFAULT_LABELS };
    } catch {
      return { ...DEFAULT_LABELS };
    }
  });

  const actions = useMemo(() => {
    const set = new Set();
    for (const role of ROLES) {
      for (const action of PERMISSION_MATRIX[role] || []) set.add(action);
    }
    return Array.from(set).sort();
  }, []);

  const isAdmin = can(role, 'manage_users');

  const updateLabel = (action, value) => {
    const next = { ...labels, [action]: value };
    setLabels(next);
    localStorage.setItem('nutrient_role_labels', JSON.stringify(next));
  };

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <BackButton fallback="/dashboard" />
      </Stack>
      <Typography variant="h4" component="h1" mb={0.5}>
        Roles & permissions
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        Permission matrix. Labels are editable locally; grants are fixed.
      </Typography>

      <Stack direction="row" spacing={1} mb={2} flexWrap="wrap" useFlexGap>
        {ROLES.map((r) => {
          const meta = getRoleMeta(r);
          return (
            <Chip
              key={r}
              label={`${meta?.title || r}${r === role ? ' (you)' : ''}`}
              color={r === role ? 'primary' : 'default'}
            />
          );
        })}
      </Stack>

      {!isAdmin && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Viewing as {role || 'guest'}. Label editing is available to admins.
        </Alert>
      )}

      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 640 }}>
          <TableHead>
            <TableRow>
              <TableCell>Permission</TableCell>
              {ROLES.map((role) => (
                <TableCell key={role} align="center">
                  {role}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {actions.map((action) => (
              <TableRow key={action} hover>
                <TableCell sx={{ minWidth: 260 }}>
                  {isAdmin ? (
                    <TextField
                      size="small"
                      fullWidth
                      value={labels[action] || action}
                      onChange={(e) => updateLabel(action, e.target.value)}
                      helperText={action}
                    />
                  ) : (
                    <>
                      <Typography variant="body2">{labels[action] || action}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {action}
                      </Typography>
                    </>
                  )}
                </TableCell>
                {ROLES.map((role) => (
                  <TableCell key={role} align="center">
                    {can(role, action) ? (
                      <CheckIcon color="success" fontSize="small" />
                    ) : (
                      <Typography variant="caption" color="text.disabled">
                        —
                      </Typography>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
