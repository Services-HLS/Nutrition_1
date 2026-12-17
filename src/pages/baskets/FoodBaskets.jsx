import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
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


const EMPTY_FORM = { name: '', projectId: '' };

export default function FoodBaskets() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [baskets, setBaskets] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectFilter, setProjectFilter] = useState(searchParams.get('projectId') || 'all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const canManage = can(role, 'manage_baskets');

  const load = useCallback(async () => {
    setLoading(true);
    const [basketRes, projRes] = await Promise.all([api.getBaskets(), api.getProjects()]);
    if (basketRes.error) {
      enqueueSnackbar(basketRes.error.message, { variant: 'error' });
    } else {
      setBaskets(basketRes.data || []);
    }
    if (!projRes.error) setProjects(projRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (projectFilter === 'all') return baskets;
    return baskets.filter((b) => b.projectId === projectFilter);
  }, [baskets, projectFilter]);

  const projectName = (id) => (id ? projects.find((p) => p.id === id)?.name || id : 'Individual');

  const openCreate = () => {
    setForm({
      name: '',
      projectId:
        projectFilter !== 'all'
          ? projectFilter
          : projects.find((p) => p.status === 'active')?.id || '',
    });
    setErrors({});
    setDialogOpen(true);
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Basket name is required';
    // Project is optional for individual basket calculations.
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCreate = async () => {
    if (!validate()) return;
    setSaving(true);
    const res = await api.createBasket({
      name: form.name.trim(),
      projectId: form.projectId || null,
      items: [],
    });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Basket created', { variant: 'success' });
    setDialogOpen(false);
    await load();
    if (typeof refresh === 'function') await refresh();
    if (res.data?.basketId) navigate(`/baskets/${res.data.basketId}`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await api.deleteBasket(deleteTarget.basketId);
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Basket deleted', { variant: 'success' });
    setDeleteTarget(null);
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  const onFilterChange = (value) => {
    setProjectFilter(value);
    if (value === 'all') searchParams.delete('projectId');
    else searchParams.set('projectId', value);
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
            Food baskets
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Project food baskets with nutrient and food-group calculations
          </Typography>
        </Box>
        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openCreate}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            New basket
          </Button>
        )}
      </Stack>

      <Stack className="gi-toolbar" direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={2}>
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 220 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Project</InputLabel>
          <Select
            label="Project"
            value={projectFilter}
            onChange={(e) => onFilterChange(e.target.value)}
          >
            <MenuItem value="all">All projects</MenuItem>
            {projects.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {loading ? (
        <Alert severity="info">Loading baskets…</Alert>
      ) : filtered.length === 0 ? (
        <Alert severity="info">No food baskets found.</Alert>
      ) : (
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 600 }}>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Project</TableCell>
                <TableCell>Items</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((basket) => (
                <TableRow key={basket.basketId} hover>
                  <TableCell>{basket.basketId}</TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, cursor: 'pointer', color: 'primary.main' }}
                      onClick={() => navigate(`/baskets/${basket.basketId}`)}
                    >
                      {basket.name}
                    </Typography>
                  </TableCell>
                  <TableCell>{projectName(basket.projectId)}</TableCell>
                  <TableCell>{(basket.items || []).length}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="View">
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/baskets/${basket.basketId}`)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {canManage && (
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(basket)}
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
        <DialogTitle>Create food basket</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={!!errors.name}
              helperText={errors.name}
              required
              fullWidth
            />
            <FormControl fullWidth error={!!errors.projectId}>
              <InputLabel>Project (optional)</InputLabel>
              <Select
                label="Project (optional)"
                value={form.projectId}
                onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
              >
                <MenuItem value="">None</MenuItem>
                {projects.map((p) => (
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
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate} disabled={saving}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete basket?</DialogTitle>
        <DialogContent>
          <Typography>Delete “{deleteTarget?.name}”?</Typography>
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
