import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import BackButton from '../../components/common/BackButton.jsx';


const EMPTY_FORM = {
  participantId: '',
  name: '',
  age: '',
  sex: 'F',
  projectId: '',
  status: 'active',
  village: '',
  hhId: '',
  activityLevel: 'moderate',
  reproductiveStatus: 'none',
  heightCm: '',
  weightKg: '',
};

export default function Participants() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [participants, setParticipants] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectFilter, setProjectFilter] = useState(searchParams.get('projectId') || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const canManage = can(role, 'manage_participants');

  const load = useCallback(async () => {
    setLoading(true);
    const projectFilterArg =
      role === 'operator' || role === 'researcher'
        ? { userId: currentUser?.id }
        : undefined;
    const [partRes, projRes] = await Promise.all([
      api.getParticipants(),
      api.getProjects(projectFilterArg),
    ]);
    if (partRes.error) {
      enqueueSnackbar(partRes.error.message, { variant: 'error' });
    } else {
      setParticipants(partRes.data || []);
    }
    if (!projRes.error) setProjects(projRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar, role, currentUser?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleProjectIds = useMemo(
    () => new Set(projects.map((p) => p.id)),
    [projects]
  );

  const filtered = useMemo(() => {
    return participants.filter((p) => {
      if (p.projectId && !visibleProjectIds.has(p.projectId) && role !== 'admin') return false;
      if (projectFilter === 'individual' && p.projectId) return false;
      if (projectFilter !== 'all' && projectFilter !== 'individual' && p.projectId !== projectFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      return true;
    });
  }, [participants, projectFilter, statusFilter, visibleProjectIds, role]);

  const projectName = (id) => (id ? projects.find((p) => p.id === id)?.name || id : 'Individual');

  const openRegister = () => {
    setForm({
      ...EMPTY_FORM,
      projectId:
        projectFilter !== 'all' && projectFilter !== 'individual'
          ? projectFilter
          : '',
    });
    setErrors({});
    setDialogOpen(true);
  };

  const validate = () => {
    const next = {};
    if (!form.participantId.trim()) next.participantId = 'Participant ID is required';
    if (!form.name.trim()) next.name = 'Name is required';
    if (form.projectId === undefined) next.projectId = 'Choose a project or individual';
    const age = Number(form.age);
    if (form.age === '' || Number.isNaN(age) || age < 0 || age > 120) {
      next.age = 'Enter a valid age (0–120)';
    }
    if (participants.some((p) => p.participantId === form.participantId.trim())) {
      next.participantId = 'Participant ID already exists';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setSaving(true);
    const ageNum = Number(form.age);
    let rdaProfileKey = 'adultFemale';
    if (ageNum < 18) rdaProfileKey = 'child';
    else if (form.sex === 'M') rdaProfileKey = 'adultMale';

    const res = await api.createParticipant({
      participantId: form.participantId.trim(),
      name: form.name.trim(),
      age: ageNum,
      sex: form.sex,
      projectId: form.projectId || null,
      status: form.status,
      activityLevel: form.activityLevel,
      reproductiveStatus: form.sex === 'F' ? form.reproductiveStatus : 'none',
      heightCm: form.heightCm === '' ? null : Number(form.heightCm),
      weightKg: form.weightKg === '' ? null : Number(form.weightKg),
      rdaProfileKey,
      flaggedAfterVersionChange: false,
      needsRecalculation: false,
      metadata: {
        village: form.village.trim() || undefined,
        hhId: form.hhId.trim() || undefined,
      },
    });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Participant registered', { variant: 'success' });
    setDialogOpen(false);
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await api.deleteParticipant(deleteTarget.participantId);
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Participant deleted', { variant: 'success' });
    setDeleteTarget(null);
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  const onProjectFilterChange = (value) => {
    setProjectFilter(value);
    if (value === 'all') {
      searchParams.delete('projectId');
    } else {
      searchParams.set('projectId', value);
    }
    setSearchParams(searchParams);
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
            Participants
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Register and filter study participants by project
          </Typography>
        </Box>
        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openRegister}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Register
          </Button>
        )}
      </Stack>

      <Stack
        className="gi-toolbar"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        mb={2}
      >
        <FormControl
          size="small"
          fullWidth
          sx={{ minWidth: { xs: 0, sm: 220 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Project</InputLabel>
          <Select
            label="Project"
            value={projectFilter}
            onChange={(e) => onProjectFilterChange(e.target.value)}
          >
            <MenuItem value="all">All projects</MenuItem>
            <MenuItem value="individual">None</MenuItem>
            {projects.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl
          size="small"
          fullWidth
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
            <MenuItem value="inactive">Inactive</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {loading ? (
        <Alert severity="info">Loading participants…</Alert>
      ) : filtered.length === 0 ? (
        <Alert severity="info">No participants match the current filters.</Alert>
      ) : (
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 700 }}>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Age</TableCell>
                <TableCell>Sex</TableCell>
                <TableCell>Activity</TableCell>
                <TableCell>Project</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.participantId} hover>
                  <TableCell>{p.participantId}</TableCell>
                  <TableCell>
                    {p.name}
                    {p.flaggedAfterVersionChange && (
                      <Chip size="small" color="warning" label="Recalc" sx={{ ml: 1 }} />
                    )}
                  </TableCell>
                  <TableCell>{p.age}</TableCell>
                  <TableCell>{p.sex}</TableCell>
                  <TableCell>{p.activityLevel || '—'}</TableCell>
                  <TableCell>{projectName(p.projectId)}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={p.status}
                      color={p.status === 'active' ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="View">
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/participants/${p.participantId}`)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {canManage && (
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(p)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Register participant</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Participant ID"
              value={form.participantId}
              onChange={(e) => setForm((f) => ({ ...f, participantId: e.target.value }))}
              error={!!errors.participantId}
              helperText={errors.participantId || 'e.g. P-009'}
              required
              fullWidth
            />
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={!!errors.name}
              helperText={errors.name}
              required
              fullWidth
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Age"
                type="number"
                value={form.age}
                onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
                error={!!errors.age}
                helperText={errors.age}
                required
                fullWidth
              />
              <FormControl fullWidth>
                <InputLabel>Sex</InputLabel>
                <Select
                  label="Sex"
                  value={form.sex}
                  onChange={(e) => setForm((f) => ({ ...f, sex: e.target.value }))}
                >
                  <MenuItem value="F">Female</MenuItem>
                  <MenuItem value="M">Male</MenuItem>
                  <MenuItem value="O">Other</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <FormControl fullWidth>
                <InputLabel>Activity level</InputLabel>
                <Select
                  label="Activity level"
                  value={form.activityLevel}
                  onChange={(e) => setForm((f) => ({ ...f, activityLevel: e.target.value }))}
                >
                  <MenuItem value="sedentary">Sedentary</MenuItem>
                  <MenuItem value="moderate">Moderate</MenuItem>
                  <MenuItem value="heavy">Heavy / very active</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth disabled={form.sex !== 'F'}>
                <InputLabel>Reproductive status</InputLabel>
                <Select
                  label="Reproductive status"
                  value={form.reproductiveStatus}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, reproductiveStatus: e.target.value }))
                  }
                >
                  <MenuItem value="none">Not applicable</MenuItem>
                  <MenuItem value="pregnant">Pregnant</MenuItem>
                  <MenuItem value="lactating">Lactating</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Height (cm)"
                type="number"
                value={form.heightCm}
                onChange={(e) => setForm((f) => ({ ...f, heightCm: e.target.value }))}
                fullWidth
              />
              <TextField
                label="Weight (kg)"
                type="number"
                value={form.weightKg}
                onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
                fullWidth
              />
            </Stack>
            <FormControl fullWidth error={!!errors.projectId}>
              <InputLabel>Project</InputLabel>
              <Select
                label="Project"
                value={form.projectId}
                onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
              >
                <MenuItem value="">None</MenuItem>
                {projects
                  .filter((p) => p.status === 'active')
                  .map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name}
                    </MenuItem>
                  ))}
              </Select>
              {errors.projectId && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
                  {errors.projectId}
                </Typography>
              )}
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Village / location (optional)"
              value={form.village}
              onChange={(e) => setForm((f) => ({ ...f, village: e.target.value }))}
              fullWidth
            />
            <TextField
              label="Household ID (optional)"
              value={form.hhId}
              onChange={(e) => setForm((f) => ({ ...f, hhId: e.target.value }))}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleRegister} disabled={saving}>
            {saving ? 'Saving…' : 'Register'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete participant?</DialogTitle>
        <DialogContent>
          <Typography>
            Delete {deleteTarget?.name} ({deleteTarget?.participantId})?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={saving}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
