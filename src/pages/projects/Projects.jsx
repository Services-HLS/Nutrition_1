import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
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
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArchiveIcon from '@mui/icons-material/Archive';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import { formatDate } from '../../utils/formatters.js';
import BackButton from '../../components/common/BackButton.jsx';


const EMPTY_FORM = {
  name: '',
  description: '',
  status: 'active',
  ownerId: '',
  assignedUsers: [],
};

function statusColor(status) {
  if (status === 'active') return 'success';
  if (status === 'archived') return 'default';
  return 'warning';
}

export default function Projects() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);

  const canManage = can(role, 'manage_projects');

  const load = useCallback(async () => {
    setLoading(true);
    const filter =
      role === 'operator' || (role === 'researcher' && !can(role, 'view_all_projects'))
        ? { userId: currentUser?.id }
        : undefined;
    const [projRes, userRes] = await Promise.all([
      api.getProjects(filter),
      api.getUsers(),
    ]);
    if (projRes.error) {
      enqueueSnackbar(projRes.error.message, { variant: 'error' });
    } else {
      setProjects(projRes.data || []);
    }
    if (!userRes.error) setUsers(userRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar, role, currentUser?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  const userName = (id) => users.find((u) => u.id === id)?.name || id || '—';

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      ownerId: currentUser?.id || '',
      assignedUsers: currentUser?.id ? [currentUser.id] : [],
    });
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (project) => {
    setEditing(project);
    setForm({
      name: project.name || '',
      description: project.description || '',
      status: project.status || 'active',
      ownerId: project.ownerId || '',
      assignedUsers: project.assignedUsers || [],
    });
    setErrors({});
    setDialogOpen(true);
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Project name is required';
    if (!form.ownerId) next.ownerId = 'Owner is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      status: form.status,
      ownerId: form.ownerId,
      assignedUsers: form.assignedUsers,
    };
    const res = editing
      ? await api.updateProject(editing.id, payload)
      : await api.createProject(payload);
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar(editing ? 'Project updated' : 'Project created', { variant: 'success' });
    setDialogOpen(false);
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  const handleConfirmAction = async () => {
    if (!confirm) return;
    setSaving(true);
    let res;
    if (confirm.type === 'archive') {
      res = await api.updateProject(confirm.project.id, { status: 'archived' });
    } else if (confirm.type === 'delete') {
      res = await api.deleteProject(confirm.project.id);
    }
    setSaving(false);
    if (res?.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar(
      confirm.type === 'archive' ? 'Project archived' : 'Project deleted',
      { variant: 'success' }
    );
    setConfirm(null);
    await load();
    if (typeof refresh === 'function') await refresh();
  };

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
            Projects
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {role === 'operator'
              ? 'Showing projects assigned to you'
              : 'Manage research projects and team assignments'}
          </Typography>
        </Box>
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        >
          <FormControl
            size="small"
            sx={{ minWidth: { xs: 0, sm: 140 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="archived">Archived</MenuItem>
            </Select>
          </FormControl>
          {canManage && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={openCreate}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              New project
            </Button>
          )}
        </Stack>
      </Stack>

      {loading ? (
        <Alert severity="info">Loading projects…</Alert>
      ) : filtered.length === 0 ? (
        <Alert severity="info">
          No projects found.
          {canManage && ' Create a project to get started.'}
        </Alert>
      ) : (
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Owner</TableCell>
                <TableCell>Team</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((project) => (
                <TableRow key={project.id} hover>
                  <TableCell>{project.id}</TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        cursor: 'pointer',
                        color: 'primary.main',
                      }}
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      {project.name}
                    </Typography>
                  </TableCell>
                  <TableCell>{userName(project.ownerId)}</TableCell>
                  <TableCell>{(project.assignedUsers || []).length}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={project.status}
                      color={statusColor(project.status)}
                    />
                  </TableCell>
                  <TableCell>{formatDate(project.createdAt)}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="View">
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/projects/${project.id}`)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {canManage && (
                      <>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => openEdit(project)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {project.status !== 'archived' && (
                          <Tooltip title="Archive">
                            <IconButton
                              size="small"
                              onClick={() =>
                                setConfirm({ type: 'archive', project })
                              }
                            >
                              <ArchiveIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Delete">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setConfirm({ type: 'delete', project })}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editing ? 'Edit project' : 'Create project'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={!!errors.name}
              helperText={errors.name}
              fullWidth
              required
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              fullWidth
              multiline
              minRows={2}
            />
            <FormControl fullWidth error={!!errors.ownerId}>
              <InputLabel>Owner</InputLabel>
              <Select
                label="Owner"
                value={form.ownerId}
                onChange={(e) => setForm((f) => ({ ...f, ownerId: e.target.value }))}
              >
                {users.map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </MenuItem>
                ))}
              </Select>
              {errors.ownerId && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                  {errors.ownerId}
                </Typography>
              )}
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Assigned users</InputLabel>
              <Select
                multiple
                label="Assigned users"
                value={form.assignedUsers}
                onChange={(e) =>
                  setForm((f) => ({ ...f, assignedUsers: e.target.value }))
                }
                renderValue={(selected) =>
                  selected.map((id) => userName(id)).join(', ')
                }
              >
                {users.map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="archived">Archived</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {confirm?.type === 'archive' ? 'Archive project?' : 'Delete project?'}
        </DialogTitle>
        <DialogContent>
          <Typography>
            {confirm?.type === 'archive'
              ? `Archive “${confirm?.project?.name}”? It will remain visible as archived.`
              : `Permanently delete “${confirm?.project?.name}”? This cannot be undone in the demo store.`}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)}>Cancel</Button>
          <Button
            color={confirm?.type === 'delete' ? 'error' : 'primary'}
            variant="contained"
            onClick={handleConfirmAction}
            disabled={saving}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
