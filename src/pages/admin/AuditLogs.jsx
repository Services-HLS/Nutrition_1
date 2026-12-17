import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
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
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import { formatDate } from '../../utils/formatters.js';
import BackButton from '../../components/common/BackButton.jsx';


export default function AuditLogs() {
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  useData();

  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('all');
  const [entityFilter, setEntityFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [query, setQuery] = useState('');

  const canView = can(role, 'view_audit_logs');

  const load = useCallback(async () => {
    setLoading(true);
    const [logRes, userRes] = await Promise.all([
      api.getAuditLogs(500),
      api.getUsers(),
    ]);
    if (logRes.error) enqueueSnackbar(logRes.error.message, { variant: 'error' });
    else setLogs(logRes.data || []);
    if (!userRes.error) setUsers(userRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar]);

  useEffect(() => {
    load();
  }, [load]);

  const actions = useMemo(
    () => Array.from(new Set(logs.map((l) => l.action))).sort(),
    [logs]
  );
  const entities = useMemo(
    () => Array.from(new Set(logs.map((l) => l.entityType))).sort(),
    [logs]
  );

  const userName = (id) => users.find((u) => u.id === id)?.name || id || '—';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false;
      if (entityFilter !== 'all' && log.entityType !== entityFilter) return false;
      if (userFilter !== 'all' && log.userId !== userFilter) return false;
      if (q) {
        const hay = [
          log.action,
          log.entityType,
          log.entityId,
          log.details,
          log.userId,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, actionFilter, entityFilter, userFilter, query]);

  if (!canView) {
    return <Alert severity="warning">Audit logs are restricted to administrators.</Alert>;
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <BackButton fallback="/dashboard" />
      </Stack>
      <Typography variant="h4" component="h1" mb={0.5}>
        Audit logs
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        Filterable history of create/update/delete and system actions
      </Typography>

      <Stack
        className="gi-toolbar"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        mb={2}
      >
        <TextField
          size="small"
          label="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          fullWidth
          sx={{ minWidth: { xs: 0, sm: 200 }, width: { xs: '100%', sm: 'auto' }, flex: 1 }}
        />
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Action</InputLabel>
          <Select
            label="Action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <MenuItem value="all">All</MenuItem>
            {actions.map((a) => (
              <MenuItem key={a} value={a}>
                {a}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Entity</InputLabel>
          <Select
            label="Entity"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
          >
            <MenuItem value="all">All</MenuItem>
            {entities.map((e) => (
              <MenuItem key={e} value={e}>
                {e}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>User</InputLabel>
          <Select
            label="User"
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
          >
            <MenuItem value="all">All</MenuItem>
            {users.map((u) => (
              <MenuItem key={u.id} value={u.id}>
                {u.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {loading ? (
        <Alert severity="info">Loading audit logs…</Alert>
      ) : filtered.length === 0 ? (
        <Alert severity="info">No audit entries match the filters.</Alert>
      ) : (
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 860 }}>
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Entity</TableCell>
                <TableCell>Record ID</TableCell>
                <TableCell>Details (old/new)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((log) => (
                <TableRow key={log.logId} hover>
                  <TableCell>
                    {formatDate(log.at, { dateStyle: 'medium', timeStyle: 'short' })}
                  </TableCell>
                  <TableCell>{userName(log.userId)}</TableCell>
                  <TableCell>{log.action}</TableCell>
                  <TableCell>{log.entityType}</TableCell>
                  <TableCell>{log.entityId || '—'}</TableCell>
                  <TableCell>{log.details || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
