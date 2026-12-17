import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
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
  Typography,
} from '@mui/material';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import { formatDate } from '../../utils/formatters.js';
import BackButton from '../../components/common/BackButton.jsx';


function resolveLink(link) {
  if (!link) return null;
  if (link.startsWith('/approvals')) return '/approvals';
  if (link === '/admin/versions' || link.startsWith('/admin/versions')) return '/versions';
  if (link.startsWith('/admin/')) return link.replace('/admin/', '/');
  if (link.startsWith('/')) return link;
  return `/${link}`;
}

export default function Notifications() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);

  const canView = can(role, 'view_notifications');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api.getNotifications({ userId: currentUser?.id });
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      setNotifications([]);
    } else {
      const rows = (res.data || []).filter(
        (n) => !n.userId || n.userId === currentUser?.id
      );
      setNotifications(rows);
    }
    setLoading(false);
  }, [enqueueSnackbar, currentUser?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    if (filter === 'read') return notifications.filter((n) => n.read);
    return notifications;
  }, [notifications, filter]);

  const markRead = async (id) => {
    setBusy(true);
    const res = await api.markNotificationRead(id);
    setBusy(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  const markAllRead = async () => {
    setBusy(true);
    const unread = notifications.filter((n) => !n.read);
    for (const n of unread) {
      await api.markNotificationRead(n.id);
    }
    setBusy(false);
    enqueueSnackbar(`Marked ${unread.length} notification(s) read`, { variant: 'success' });
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  const openRelated = async (n) => {
    if (!n.read) await markRead(n.id);
    const path = resolveLink(n.link);
    if (path) navigate(path);
    else enqueueSnackbar('No related page for this notification', { variant: 'info' });
  };

  if (!canView) {
    return (
      <Alert severity="warning">You do not have permission to view notifications.</Alert>
    );
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <BackButton fallback="/dashboard" />
      </Stack>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" component="h1">
            Notifications
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Approvals, reference updates, and system messages
          </Typography>
        </Box>
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        >
          <FormControl
            size="small"
            sx={{ minWidth: { xs: 0, sm: 140 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel>Filter</InputLabel>
            <Select
              label="Filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="unread">Unread</MenuItem>
              <MenuItem value="read">Read</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<DoneAllIcon />}
            onClick={markAllRead}
            disabled={busy || !notifications.some((n) => !n.read)}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Mark all read
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Alert severity="info">Loading notifications…</Alert>
      ) : filtered.length === 0 ? (
        <Alert severity="info">No notifications to show.</Alert>
      ) : (
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow>
                <TableCell>Status</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Message</TableCell>
                <TableCell>When</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((n) => (
                <TableRow
                  key={n.id}
                  hover
                  sx={{
                    backgroundColor: n.read ? 'transparent' : 'rgba(27, 154, 170, 0.06)',
                  }}
                >
                  <TableCell>
                    <Chip
                      size="small"
                      label={n.read ? 'Read' : 'Unread'}
                      color={n.read ? 'default' : 'info'}
                    />
                  </TableCell>
                  <TableCell>{n.type}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={n.read ? 400 : 600}>
                      {n.title}
                    </Typography>
                  </TableCell>
                  <TableCell>{n.message}</TableCell>
                  <TableCell>
                    {formatDate(n.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      {!n.read && (
                        <Button size="small" onClick={() => markRead(n.id)} disabled={busy}>
                          Mark read
                        </Button>
                      )}
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => openRelated(n)}
                        disabled={busy}
                      >
                        Open
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
