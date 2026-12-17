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
  projectId: '',
  status: 'draft',
};

export default function Recipes() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [recipes, setRecipes] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const canManage = can(role, 'manage_recipes');

  const load = useCallback(async () => {
    setLoading(true);
    const [recipeRes, projRes] = await Promise.all([api.getRecipes(), api.getProjects()]);
    if (recipeRes.error) {
      enqueueSnackbar(recipeRes.error.message, { variant: 'error' });
    } else {
      setRecipes(recipeRes.data || []);
    }
    if (!projRes.error) setProjects(projRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return recipes.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (projectFilter !== 'all') {
        if (projectFilter === 'none') return !r.projectId;
        if (r.projectId !== projectFilter) return false;
      }
      return true;
    });
  }, [recipes, statusFilter, projectFilter]);

  const projectName = (id) => {
    if (!id) return '—';
    return projects.find((p) => p.id === id)?.name || id;
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (recipe) => {
    setEditing(recipe);
    setForm({
      name: recipe.name || '',
      projectId: recipe.projectId || '',
      status: recipe.status || 'draft',
    });
    setErrors({});
    setDialogOpen(true);
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Recipe name is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      projectId: form.projectId || null,
      status: form.status,
    };
    const res = editing
      ? await api.updateRecipe(editing.recipeId, payload)
      : await api.createRecipe(payload);
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar(editing ? 'Recipe updated' : 'Recipe created', { variant: 'success' });
    setDialogOpen(false);
    await load();
    if (typeof refresh === 'function') await refresh();
    if (!editing && res.data?.recipeId) {
      navigate(`/recipes/${res.data.recipeId}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await api.deleteRecipe(deleteTarget.recipeId);
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Recipe deleted', { variant: 'success' });
    setDeleteTarget(null);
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
            Recipes
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Composite dishes with mapped ingredients and nutrient aggregates
          </Typography>
        </Box>
        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openCreate}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            New recipe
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
          sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Status</InputLabel>
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="draft">Draft</MenuItem>
            <MenuItem value="published">Published</MenuItem>
          </Select>
        </FormControl>
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 220 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Project</InputLabel>
          <Select
            label="Project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <MenuItem value="all">All projects</MenuItem>
            <MenuItem value="none">No project</MenuItem>
            {projects.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {loading ? (
        <Alert severity="info">Loading recipes…</Alert>
      ) : filtered.length === 0 ? (
        <Alert severity="info">No recipes found.</Alert>
      ) : (
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 680 }}>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Project</TableCell>
                <TableCell>Ingredients</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((recipe) => (
                <TableRow key={recipe.recipeId} hover>
                  <TableCell>{recipe.recipeId}</TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, cursor: 'pointer', color: 'primary.main' }}
                      onClick={() => navigate(`/recipes/${recipe.recipeId}`)}
                    >
                      {recipe.name}
                    </Typography>
                  </TableCell>
                  <TableCell>{projectName(recipe.projectId)}</TableCell>
                  <TableCell>{(recipe.ingredients || []).length}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={recipe.status}
                      color={recipe.status === 'published' ? 'success' : 'warning'}
                    />
                  </TableCell>
                  <TableCell>{formatDate(recipe.createdAt)}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="View">
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/recipes/${recipe.recipeId}`)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {canManage && (
                      <>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => openEdit(recipe)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeleteTarget(recipe)}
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
        <DialogTitle>{editing ? 'Edit recipe' : 'Create recipe'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={!!errors.name}
              helperText={errors.name}
              required
              fullWidth
            />
            <FormControl fullWidth>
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
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="published">Published</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete recipe?</DialogTitle>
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
