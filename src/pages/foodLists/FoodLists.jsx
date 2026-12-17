import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import AddIcon from '@mui/icons-material/Add';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { FOOD_LIST_TYPES } from '../../data/workflowConstants.js';
import { can } from '../../utils/permissions.js';
import DietCalPanel from '../../components/common/DietCalPanel';
import BackButton from '../../components/common/BackButton.jsx';


const EMPTY = {
  name: '',
  type: 'custom',
  projectId: '',
  description: '',
  status: 'draft',
};

export default function FoodLists() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { enqueueSnackbar } = useSnackbar();
  const { role } = useAuth();
  const { refresh } = useData();

  const [lists, setLists] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState(searchParams.get('projectId') || 'all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const canManage =
    can(role, 'manage_recalls') || can(role, 'manage_projects') || can(role, 'enter_foods');

  const load = useCallback(async () => {
    const [listRes, projRes] = await Promise.all([api.getFoodLists(), api.getProjects()]);
    if (!listRes.error) setLists(listRes.data || []);
    if (!projRes.error) setProjects(projRes.data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (projectFilter === 'all') return lists;
    return lists.filter((l) => l.projectId === projectFilter);
  }, [lists, projectFilter]);

  const typeLabel = (id) => FOOD_LIST_TYPES.find((t) => t.id === id)?.label || id;

  const create = async () => {
    if (!form.name.trim()) {
      enqueueSnackbar('Name is required', { variant: 'warning' });
      return;
    }
    setSaving(true);
    const res = await api.createFoodList({
      ...form,
      projectId: form.projectId || null,
      items: [],
    });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Food list created', { variant: 'success' });
    setOpen(false);
    setForm(EMPTY);
    await load();
    if (typeof refresh === 'function') refresh();
    navigate(`/food-lists/${res.data.listId}`);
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
            Food lists
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Curated lists for market-basket, FFQ, and menu evaluation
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
            sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel>Project</InputLabel>
            <Select
              label="Project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <MenuItem value="all">All projects</MenuItem>
              {projects.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {canManage && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setOpen(true)}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              New list
            </Button>
          )}
        </Stack>
      </Stack>

      <DietCalPanel title="Lists">
        <TableContainer className="table-scroll">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Project</TableCell>
                <TableCell>Items</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((list) => (
                <TableRow
                  key={list.listId}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/food-lists/${list.listId}`)}
                >
                  <TableCell>{list.name}</TableCell>
                  <TableCell>{typeLabel(list.type)}</TableCell>
                  <TableCell>
                    {projects.find((p) => p.id === list.projectId)?.name || list.projectId || '—'}
                  </TableCell>
                  <TableCell>{(list.items || []).length}</TableCell>
                  <TableCell>
                    <Chip size="small" label={list.status} />
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Typography variant="body2" color="text.secondary">
                      No food lists yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </DietCalPanel>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create food list</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                label="Type"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                {FOOD_LIST_TYPES.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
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
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              fullWidth
              multiline
              minRows={2}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={create} disabled={saving}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
