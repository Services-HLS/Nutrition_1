import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import { useNotify } from '../../hooks/useNotify';

function emptyNutrientMap(nutrients) {
  const map = {};
  for (const n of nutrients || []) {
    map[n.code] = '';
  }
  return map;
}

function buildNutrientsPayload(nutrientInputs) {
  const nutrients = {};
  for (const [code, raw] of Object.entries(nutrientInputs || {})) {
    const trimmed = String(raw ?? '').trim();
    if (trimmed === '') {
      nutrients[code] = { value: null, missing: true };
    } else {
      const num = Number(trimmed);
      if (Number.isNaN(num)) {
        nutrients[code] = { value: null, missing: true };
      } else {
        nutrients[code] = { value: num, missing: false };
      }
    }
  }
  return nutrients;
}

/**
 * Dialog to propose or add a reference food.
 * Operators/researchers submit for approval; admins can add directly.
 */
export default function FoodFormDialog({
  open,
  onClose,
  food = null,
  onSaved,
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const { role } = useAuth();
  const {
    nutrients = [],
    foodGroups = [],
    meta = {},
    refresh,
    createFood,
    updateFood,
    submitFoodApproval,
  } = useData();
  const notify = useNotify();
  const isAdmin = can(role, 'manage_foods');
  const canPropose = can(role, 'propose_foods') || isAdmin;
  const isEdit = Boolean(food?.foodId);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [aliases, setAliases] = useState('');
  const [foodGroupId, setFoodGroupId] = useState('');
  const [source, setSource] = useState('In-house');
  const [nutrientInputs, setNutrientInputs] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (food) {
      setCode(food.code || '');
      setName(food.name || '');
      setAliases((food.aliases || []).join(', '));
      setFoodGroupId(food.foodGroupId || '');
      setSource(food.source || 'In-house');
      const inputs = emptyNutrientMap(nutrients);
      for (const n of nutrients) {
        const cell = food.nutrients?.[n.code];
        if (cell && !cell.missing && cell.value !== null && cell.value !== undefined) {
          inputs[n.code] = String(cell.value);
        }
      }
      setNutrientInputs(inputs);
    } else {
      setCode('');
      setName('');
      setAliases('');
      setFoodGroupId(foodGroups[0]?.id || '');
      setSource('In-house');
      setNutrientInputs(emptyNutrientMap(nutrients));
    }
  }, [open, food, nutrients, foodGroups]);

  const sortedNutrients = useMemo(
    () => [...nutrients].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [nutrients]
  );

  const handleSubmit = async () => {
    setError('');
    if (!name.trim() || !code.trim() || !foodGroupId) {
      setError('Code, name, and food group are required.');
      return;
    }
    if (!canPropose && !isAdmin) {
      setError('You do not have permission to add or propose foods.');
      return;
    }

    const payload = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      aliases: aliases
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      foodGroupId,
      source: source.trim() || 'In-house',
      sourceVersion: meta.referenceVersion || food?.sourceVersion,
      nutrients: buildNutrientsPayload(nutrientInputs),
    };

    setSaving(true);
    try {
      let res;
      if (isEdit) {
        res = await updateFood(food.foodId, payload);
      } else if (isAdmin) {
        res = await createFood({ ...payload, status: 'approved' });
      } else {
        res = await submitFoodApproval(payload);
      }

      if (res.error) {
        setError(res.error.message || 'Save failed');
        notify(res.error.message || 'Save failed', { variant: 'error' });
        return;
      }

      const msg = isEdit
        ? 'Food updated'
        : isAdmin
          ? 'Food added to reference bank'
          : 'Food submitted for approval';
      notify(msg, { variant: 'success' });
      if (typeof refresh === 'function') await refresh();
      if (typeof onSaved === 'function') onSaved(res.data);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const title = isEdit
    ? `Edit food — ${food?.code || ''}`
    : isAdmin
      ? 'Add reference food'
      : 'Propose new food';

  return (
    <Dialog
      open={open}
      onClose={() => !saving && onClose()}
      maxWidth="md"
      fullWidth
      fullScreen={fullScreen}
    >
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        {!isAdmin && !isEdit && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Your submission will enter the approval queue.
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Stack spacing={2}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 2fr' },
              gap: 2,
            }}
          >
            <TextField
              label="Food code"
              fullWidth
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={isEdit}
            />
            <TextField
              label="Food name"
              fullWidth
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' },
              gap: 2,
            }}
          >
            <TextField
              label="Aliases (comma-separated)"
              fullWidth
              value={aliases}
              onChange={(e) => setAliases(e.target.value)}
              placeholder="roti, phulka"
            />
            <FormControl fullWidth required>
              <InputLabel id="fg-label">Food group</InputLabel>
              <Select
                labelId="fg-label"
                label="Food group"
                value={foodGroupId}
                onChange={(e) => setFoodGroupId(e.target.value)}
              >
                {foodGroups.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    {g.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <TextField
            label="Source tag"
            fullWidth
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />

          <Box>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Nutrient values (per 100 g edible)
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={1.5}>
              Leave blank to mark as missing (never treated as zero).
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(3, 1fr)',
                  md: 'repeat(4, 1fr)',
                },
                gap: 1.5,
              }}
            >
              {sortedNutrients.map((n) => (
                <TextField
                  key={n.code}
                  size="small"
                  fullWidth
                  type="number"
                  label={`${n.shortName} (${n.unitShort})`}
                  value={nutrientInputs[n.code] ?? ''}
                  onChange={(e) =>
                    setNutrientInputs((prev) => ({ ...prev, [n.code]: e.target.value }))
                  }
                  inputProps={{ step: 'any' }}
                />
              ))}
            </Box>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions
        sx={{
          px: 3,
          py: 2,
          flexWrap: 'wrap',
          gap: 1,
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          '& > :not(style)': { width: { xs: '100%', sm: 'auto' }, m: { xs: 0 } },
        }}
      >
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
          {isEdit ? 'Save changes' : isAdmin ? 'Add food' : 'Submit for approval'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
