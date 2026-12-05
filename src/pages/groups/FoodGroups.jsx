import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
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
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import { formatNumber } from '../../utils/formatters';
import { useNotify } from '../../hooks/useNotify';
import DietCalPanel, { ActionTile } from '../../components/common/DietCalPanel';

export default function FoodGroups() {
  const { role } = useAuth();
  const { foodGroups = [], foods = [], refresh, updateFoodGroup } = useData();
  const notify = useNotify();
  const canManage = can(role, 'manage_food_groups');

  const [mode, setMode] = useState('edit');
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', diversityMinGrams: 25 });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');

  const foodCountByGroup = useMemo(() => {
    const map = {};
    for (const f of foods) {
      map[f.foodGroupId] = (map[f.foodGroupId] || 0) + 1;
    }
    return map;
  }, [foods]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...foodGroups]
      .filter((g) => {
        if (!q) return true;
        return [g.name, g.code, g.id].join(' ').toLowerCase().includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [foodGroups, search]);

  const openEdit = (group) => {
    setSelected(group);
    setMode('edit');
    setForm({
      name: group.name || '',
      code: group.code || '',
      diversityMinGrams: group.diversityMinGrams ?? 25,
    });
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await updateFoodGroup(selected.id, {
        name: form.name.trim(),
        code: form.code.trim(),
        diversityMinGrams: Number(form.diversityMinGrams) || 0,
      });
      if (res.error) {
        notify(res.error.message || 'Update failed', { variant: 'error' });
      } else {
        notify('Food group updated', { variant: 'success' });
        setEditOpen(false);
        if (typeof refresh === 'function') await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%', minWidth: 0 }}>
      <DietCalPanel title="Food Groups" sx={{ mb: 2 }}>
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
            label="Add new Food Group"
            icon={<AddIcon sx={{ fontSize: 28, color: 'primary.main' }} />}
            active={mode === 'add'}
            disabled={!canManage}
            onClick={() => {
              setMode('add');
              setEditOpen(true);
              setSelected(null);
              setNewName('');
            }}
          />
          <ActionTile
            label="Edit existing Food Group"
            icon={<EditIcon sx={{ fontSize: 28, color: '#E67E22' }} />}
            active={mode === 'edit'}
            disabled={!canManage}
            onClick={() => setMode('edit')}
          />
        </Box>

        <TextField
          size="small"
          placeholder="Search groups…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ mb: 2, maxWidth: 320 }}
          fullWidth
        />

        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Code</TableCell>
                <TableCell align="right">Diversity min (g)</TableCell>
                <TableCell align="right">Foods</TableCell>
                {canManage && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((g) => (
                <TableRow
                  key={g.id}
                  hover
                  selected={selected?.id === g.id}
                  sx={{ cursor: canManage ? 'pointer' : 'default' }}
                  onClick={() => canManage && openEdit(g)}
                >
                  <TableCell>{g.name}</TableCell>
                  <TableCell>{g.code}</TableCell>
                  <TableCell align="right">{formatNumber(g.diversityMinGrams ?? 0, 0)}</TableCell>
                  <TableCell align="right">{foodCountByGroup[g.id] || 0}</TableCell>
                  {canManage && (
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <IconButton size="small" aria-label="Edit" onClick={() => openEdit(g)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </DietCalPanel>

      <Dialog open={editOpen} onClose={() => !saving && setEditOpen(false)} maxWidth="sm" fullWidth>
        <Box className="dc-panel-header">{mode === 'add' ? 'Add / Edit Food Group' : 'Add / Edit Food Group'}</Box>
        <DialogContent sx={{ pt: 2 }}>
          {mode === 'add' ? (
            <Box className="dc-or-split">
              <Box>
                <ActionTile
                  label="Add new Food Group"
                  active
                  icon={<AddIcon sx={{ fontSize: 28, color: 'primary.main' }} />}
                  onClick={() => {}}
                />
                <Typography variant="subtitle2" sx={{ mt: 2 }} gutterBottom>
                  Enter Food Group Name:
                </Typography>
                <TextField
                  fullWidth
                  size="small"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <Button
                  variant="contained"
                  sx={{ mt: 2 }}
                  disabled
                  onClick={() =>
                    notify('Creating new food groups is reserved for seed/admin import', {
                      variant: 'info',
                    })
                  }
                >
                  ADD
                </Button>
              </Box>
              <Box className="dc-or-badge">OR</Box>
              <Box>
                <ActionTile
                  label="Edit existing Food Group"
                  icon={<EditIcon sx={{ fontSize: 28, color: '#E67E22' }} />}
                  onClick={() => setMode('edit')}
                />
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
                  Select a group from the table to edit.
                </Typography>
              </Box>
            </Box>
          ) : (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Enter new Name"
                fullWidth
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              <TextField
                label="Code"
                fullWidth
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              />
              <TextField
                label="Diversity minimum grams"
                type="number"
                fullWidth
                value={form.diversityMinGrams}
                onChange={(e) => setForm((f) => ({ ...f, diversityMinGrams: e.target.value }))}
              />
              <Typography variant="caption" color="text.secondary">
                *Note: You can edit food groups you manage.
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditOpen(false)} disabled={saving}>
            Cancel
          </Button>
          {mode === 'edit' && (
            <Button variant="contained" onClick={handleSave} disabled={saving || !form.name.trim()}>
              Update
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
