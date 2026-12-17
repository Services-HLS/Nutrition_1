import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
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
  Divider,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import { useNotify } from '../../hooks/useNotify';
import DietCalPanel, { ActionTile } from '../../components/common/DietCalPanel';

const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'energy', label: 'Energy' },
  { value: 'macro', label: 'Macros' },
  { value: 'mineral', label: 'Minerals' },
  { value: 'vitamin', label: 'Vitamins' },
  { value: 'other', label: 'Other' },
];

const emptyForm = {
  name: '',
  shortName: '',
  unit: '',
  unitShort: '',
  category: 'macro',
};

export default function NutrientDataBank() {
  const { role } = useAuth();
  const { nutrients = [], meta = {}, updateNutrient: updateNutrientCtx, refresh } = useData();
  const notify = useNotify();
  const canEdit = can(role, 'manage_nutrients');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selected, setSelected] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...nutrients]
      .filter((n) => (category === 'all' ? true : n.category === category))
      .filter((n) => {
        if (!q) return true;
        return [n.name, n.shortName, n.code, n.unit, n.unitShort]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [nutrients, search, category]);

  const pageRows = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const openDetail = (row) => {
    setSelected(row);
    setDrawerOpen(true);
  };

  const openEdit = (row) => {
    setSelected(row);
    setForm({
      name: row.name || '',
      shortName: row.shortName || '',
      unit: row.unit || '',
      unitShort: row.unitShort || '',
      category: row.category || 'macro',
    });
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const mutate = updateNutrientCtx || null;
      const res = mutate
        ? await mutate(selected.code, {
            name: form.name.trim(),
            shortName: form.shortName.trim(),
            unit: form.unit.trim(),
            unitShort: form.unitShort.trim(),
            category: form.category,
          })
        : null;
      if (!res || res.error) {
        notify(res?.error?.message || 'Update failed', { variant: 'error' });
      } else {
        notify('Nutrient updated', { variant: 'success' });
        setEditOpen(false);
        if (typeof refresh === 'function') await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <DietCalPanel
        title={`Nutrients · Version ${meta.referenceVersion || '—'}`}
        sx={{ mb: 2 }}
        bodySx={{ pb: 1 }}
        showBack
        backFallback="/dashboard"
      >
        <Box
          sx={{
            mb: 2,
            display: 'grid',
            gap: 1.25,
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            width: '100%',
            minWidth: 0,
          }}
        >
          <ActionTile
            label="Add new Nutrient"
            icon={<AddIcon sx={{ fontSize: 28, color: 'primary.main' }} />}
            disabled={!canEdit}
            onClick={() => notify('Use seed/admin tools to register new nutrient codes', { variant: 'info' })}
          />
          <ActionTile
            label="Edit existing Nutrient"
            icon={<EditIcon sx={{ fontSize: 28, color: '#E67E22' }} />}
            disabled={!canEdit || !selected}
            active={Boolean(selected)}
            onClick={() => selected && openEdit(selected)}
          />
        </Box>

        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ mb: 1.5 }}
        >
          <TextField
            size="small"
            placeholder="Search name, short name, code…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 220 }, flex: 1, width: { xs: '100%', sm: 'auto' } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <FormControl
            size="small"
            sx={{ minWidth: { xs: 0, sm: 150 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel id="nut-cat-label">Category</InputLabel>
            <Select
              labelId="nut-cat-label"
              label="Category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(0);
              }}
            >
              {CATEGORIES.map((c) => (
                <MenuItem key={c.value} value={c.value}>
                  {c.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <TableContainer
          className="table-scroll"
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nutrient Name</TableCell>
                <TableCell>Nutrient Short Name</TableCell>
                <TableCell>Unit Name</TableCell>
                <TableCell>Unit Short Name</TableCell>
                <TableCell>Code</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
          <TableBody>
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7}>
                  <Typography color="text.secondary" align="center" py={3}>
                    No nutrients match your filters.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {pageRows.map((row) => (
              <TableRow
                key={row.code}
                hover
                selected={selected?.code === row.code}
                sx={{ cursor: 'pointer' }}
                onClick={() => {
                  setSelected(row);
                  openDetail(row);
                }}
              >
                <TableCell>
                  {row.name}
                  {row.shortName ? ` (${row.shortName})` : ''}
                </TableCell>
                <TableCell>{row.shortName}</TableCell>
                <TableCell>{row.unit}</TableCell>
                <TableCell>{row.unitShort}</TableCell>
                <TableCell>
                  <Chip size="small" label={row.code} variant="outlined" />
                </TableCell>
                <TableCell sx={{ textTransform: 'capitalize' }}>{row.category}</TableCell>
                <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                  <IconButton size="small" aria-label="View" onClick={() => openDetail(row)}>
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                  {canEdit && (
                    <IconButton size="small" aria-label="Edit" onClick={() => openEdit(row)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={filtered.length}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </TableContainer>
      </DietCalPanel>

      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: { xs: 300, sm: 380 }, p: 3 }} role="presentation">
          <Typography variant="h6" gutterBottom>
            {selected?.name || 'Nutrient'}
          </Typography>
          <Divider sx={{ mb: 2 }} />
          {selected && (
            <Stack spacing={1.5}>
              <DetailRow label="Code" value={selected.code} />
              <DetailRow label="Short name" value={selected.shortName} />
              <DetailRow label="Unit" value={`${selected.unit} (${selected.unitShort})`} />
              <DetailRow label="Category" value={selected.category} />
              <DetailRow label="Sort order" value={String(selected.sortOrder ?? '—')} />
              {canEdit && (
                <Button variant="contained" onClick={() => { setDrawerOpen(false); openEdit(selected); }}>
                  Edit nutrient
                </Button>
              )}
            </Stack>
          )}
        </Box>
      </Drawer>

      <Dialog open={editOpen} onClose={() => !saving && setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit nutrient — {selected?.code}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Nutrient Name"
              fullWidth
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <TextField
              label="Short Name"
              fullWidth
              value={form.shortName}
              onChange={(e) => setForm((f) => ({ ...f, shortName: e.target.value }))}
            />
            <TextField
              label="Unit Name"
              fullWidth
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
            />
            <TextField
              label="Unit Short Name"
              fullWidth
              value={form.unitShort}
              onChange={(e) => setForm((f) => ({ ...f, unitShort: e.target.value }))}
            />
            <FormControl fullWidth>
              <InputLabel id="edit-cat">Category</InputLabel>
              <Select
                labelId="edit-cat"
                label="Category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                  <MenuItem key={c.value} value={c.value}>
                    {c.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !form.name.trim()}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function DetailRow({ label, value }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body1" sx={{ textTransform: label === 'Category' ? 'capitalize' : 'none' }}>
        {value || '—'}
      </Typography>
    </Box>
  );
}
