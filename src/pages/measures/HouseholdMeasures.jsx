import { useMemo, useState } from 'react';
import {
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
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import { formatNumber } from '../../utils/formatters';
import { useNotify } from '../../hooks/useNotify';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DietCalPanel, { ActionTile } from '../../components/common/DietCalPanel';

const emptyForm = {
  foodId: '',
  name: '',
  unitType: 'piece',
  sizeVariation: 'standard',
  edibleGrams: '',
  multiplier: 1,
  grossWeight: '',
  ediblePortionPercent: '100',
  conversionSource: 'Household conversion',
  notes: '',
};

const SIZE_VARIATIONS = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
  { id: 'standard', label: 'Standard' },
];

export default function HouseholdMeasures() {
  const { role } = useAuth();
  const {
    measures = [],
    foods = [],
    refresh,
    createMeasure,
    updateMeasure,
    deleteMeasure,
  } = useData();
  const notify = useNotify();
  const canManage = can(role, 'manage_measures');

  const [foodFilter, setFoodFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, measure: null });

  const foodName = useMemo(() => {
    const map = {};
    for (const f of foods) map[f.foodId] = f.name;
    return map;
  }, [foods]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...measures]
      .filter((m) => (foodFilter === 'all' ? true : m.foodId === foodFilter))
      .filter((m) => {
        if (!q) return true;
        const hay = [m.name, m.unitType, m.measureId, foodName[m.foodId], m.foodId]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => (foodName[a.foodId] || '').localeCompare(foodName[b.foodId] || ''));
  }, [measures, foodFilter, search, foodName]);

  const pageRows = rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      foodId: foodFilter !== 'all' ? foodFilter : foods[0]?.foodId || '',
    });
    setDialogOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      foodId: m.foodId,
      name: m.name || '',
      unitType: m.unitType || 'piece',
      sizeVariation: m.sizeVariation || 'standard',
      edibleGrams: String(m.edibleGrams ?? ''),
      multiplier: m.multiplier ?? 1,
      grossWeight: String(m.grossWeight ?? m.edibleGrams ?? ''),
      ediblePortionPercent: String(m.ediblePortionPercent ?? 100),
      conversionSource: m.conversionSource || 'Household conversion',
      notes: m.notes || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.foodId || !form.name.trim() || form.edibleGrams === '') {
      notify('Food, name, and edible grams are required', { variant: 'error' });
      return;
    }
    if (Number(form.edibleGrams) < 0 || Number(form.multiplier) <= 0) {
      notify('Edible grams cannot be negative and multiplier must be > 0', { variant: 'error' });
      return;
    }
    const payload = {
      foodId: form.foodId,
      name: form.name.trim(),
      unitType: form.unitType.trim() || 'piece',
      sizeVariation: form.sizeVariation || 'standard',
      edibleGrams: Number(form.edibleGrams),
      multiplier: Number(form.multiplier) || 1,
      grossWeight: form.grossWeight === '' ? Number(form.edibleGrams) : Number(form.grossWeight),
      ediblePortionPercent:
        form.ediblePortionPercent === '' ? 100 : Number(form.ediblePortionPercent),
      conversionSource: form.conversionSource || 'Household conversion',
      notes: form.notes || null,
    };
    setSaving(true);
    try {
      const res = editing
        ? await updateMeasure(editing.measureId, payload)
        : await createMeasure(payload);
      if (res.error) {
        notify(res.error.message || 'Save failed', { variant: 'error' });
      } else {
        notify(editing ? 'Measure updated' : 'Measure created', { variant: 'success' });
        setDialogOpen(false);
        if (typeof refresh === 'function') await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm.measure) return;
    setSaving(true);
    try {
      const res = await deleteMeasure(confirm.measure.measureId);
      if (res.error) {
        notify(res.error.message || 'Delete failed', { variant: 'error' });
      } else {
        notify('Measure deleted', { variant: 'success' });
        setConfirm({ open: false, measure: null });
        if (typeof refresh === 'function') await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <DietCalPanel
        title="Size / Household Measures"
        sx={{ mb: 2 }}
        bodySx={{ pb: 1 }}
        showBack
        backFallback="/dashboard"
      >
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Four size variations (small / medium / large / standard) with edible portion in grams for
          pieces, teaspoons, tablespoons, cups and standardized packets.
        </Typography>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
          {canManage && (
            <ActionTile
              label="Add Measure"
              icon={<AddIcon sx={{ fontSize: 28, color: 'primary.main' }} />}
              onClick={openCreate}
            />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Map common portions to edible grams for dietary recall entry
        </Typography>
      </DietCalPanel>

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
        >
          <TextField
            size="small"
            fullWidth
            placeholder="Search measure or food…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: { xs: 0, sm: 220 }, flex: 1 }}
          />
          <FormControl
            size="small"
            sx={{ minWidth: { xs: 0, sm: 240 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel id="food-filter">Food</InputLabel>
            <Select
              labelId="food-filter"
              label="Food"
              value={foodFilter}
              onChange={(e) => {
                setFoodFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All foods</MenuItem>
              {[...foods]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((f) => (
                  <MenuItem key={f.foodId} value={f.foodId}>
                    {f.name}
                  </MenuItem>
                ))}
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      <TableContainer className="table-scroll" component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Food</TableCell>
              <TableCell>Measure</TableCell>
              <TableCell>Unit type</TableCell>
              <TableCell>Size</TableCell>
              <TableCell align="right">Gross g</TableCell>
              <TableCell align="right">Edible %</TableCell>
              <TableCell align="right">Net edible g</TableCell>
              <TableCell>Source</TableCell>
              {canManage && <TableCell align="right">Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={canManage ? 9 : 8}>
                  <Typography color="text.secondary" align="center" py={3}>
                    No measures found.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {pageRows.map((m) => (
              <TableRow key={m.measureId} hover>
                <TableCell>{foodName[m.foodId] || m.foodId}</TableCell>
                <TableCell>
                  {m.name}
                  {m.notes ? (
                    <Typography variant="caption" display="block" color="text.secondary">
                      {m.notes}
                    </Typography>
                  ) : null}
                </TableCell>
                <TableCell>{m.unitType}</TableCell>
                <TableCell>
                  {SIZE_VARIATIONS.find((s) => s.id === m.sizeVariation)?.label ||
                    m.sizeVariation ||
                    'Standard'}
                </TableCell>
                <TableCell align="right">{formatNumber(m.grossWeight ?? m.edibleGrams, 1)}</TableCell>
                <TableCell align="right">{formatNumber(m.ediblePortionPercent ?? 100, 0)}</TableCell>
                <TableCell align="right">{formatNumber(m.edibleGrams, 1)}</TableCell>
                <TableCell>
                  <Typography variant="caption" color="text.secondary">
                    {m.conversionSource || '—'}
                  </Typography>
                </TableCell>
                {canManage && (
                  <TableCell align="right">
                    <IconButton size="small" aria-label="Edit" onClick={() => openEdit(m)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label="Delete"
                      onClick={() => setConfirm({ open: true, measure: m })}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={rows.length}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25]}
        />
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit measure' : 'Add measure'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth required>
              <InputLabel id="meas-food">Food</InputLabel>
              <Select
                labelId="meas-food"
                label="Food"
                value={form.foodId}
                onChange={(e) => setForm((f) => ({ ...f, foodId: e.target.value }))}
              >
                {foods.map((f) => (
                  <MenuItem key={f.foodId} value={f.foodId}>
                    {f.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Measure name"
              fullWidth
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="cup, piece (medium), teaspoon…"
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Unit type"
                fullWidth
                value={form.unitType}
                onChange={(e) => setForm((f) => ({ ...f, unitType: e.target.value }))}
                placeholder="piece, tsp, tbsp, cup…"
              />
              <FormControl fullWidth required>
                <InputLabel id="meas-size">Size variation</InputLabel>
                <Select
                  labelId="meas-size"
                  label="Size variation"
                  value={form.sizeVariation || 'standard'}
                  onChange={(e) => setForm((f) => ({ ...f, sizeVariation: e.target.value }))}
                >
                  {SIZE_VARIATIONS.map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      {s.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <TextField
              label="Gross weight (g)"
              type="number"
              fullWidth
              value={form.grossWeight}
              onChange={(e) => setForm((f) => ({ ...f, grossWeight: e.target.value }))}
              helperText="Optional; used with edible % to derive net edible grams"
            />
            <TextField
              label="Edible portion %"
              type="number"
              fullWidth
              value={form.ediblePortionPercent}
              onChange={(e) => setForm((f) => ({ ...f, ediblePortionPercent: e.target.value }))}
            />
            <TextField
              label="Net edible grams"
              type="number"
              fullWidth
              required
              value={form.edibleGrams}
              onChange={(e) => setForm((f) => ({ ...f, edibleGrams: e.target.value }))}
            />
            <TextField
              label="Multiplier"
              type="number"
              fullWidth
              value={form.multiplier}
              onChange={(e) => setForm((f) => ({ ...f, multiplier: e.target.value }))}
            />
            <TextField
              label="Conversion source"
              fullWidth
              value={form.conversionSource}
              onChange={(e) => setForm((f) => ({ ...f, conversionSource: e.target.value }))}
            />
            <TextField
              label="Notes"
              fullWidth
              multiline
              minRows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={confirm.open}
        title="Delete measure?"
        message={`Delete “${confirm.measure?.name || ''}” for ${
          foodName[confirm.measure?.foodId] || confirm.measure?.foodId || ''
        }?`}
        confirmLabel="Delete"
        loading={saving}
        onClose={() => setConfirm({ open: false, measure: null })}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
