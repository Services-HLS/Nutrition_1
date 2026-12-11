import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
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
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { QUANTITY_UNITS, quantityToGrams } from '../../data/workflowConstants.js';
import { calculateFoodEntryNutrients } from '../../services/calculation.js';
import { can } from '../../utils/permissions.js';
import { formatNutrientValue } from '../../utils/formatters.js';
import DietCalPanel from '../../components/common/DietCalPanel';

const PREVIEW = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'CA', 'FE', 'VITC'];

export default function FoodListDetail() {
  const { listId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { role } = useAuth();
  const { refresh } = useData();

  const [list, setList] = useState(null);
  const [foods, setFoods] = useState([]);
  const [nutrients, setNutrients] = useState([]);
  const [measures, setMeasures] = useState([]);
  const [food, setFood] = useState(null);
  const [quantity, setQuantity] = useState('1');
  const [unitId, setUnitId] = useState('g');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const canManage =
    can(role, 'manage_recalls') || can(role, 'manage_projects') || can(role, 'enter_foods');

  const load = useCallback(async () => {
    const [listRes, foodRes, nutRes, measRes] = await Promise.all([
      api.getFoodList(listId),
      api.getFoods({ status: 'approved' }),
      api.getNutrients(),
      api.getMeasures(),
    ]);
    if (listRes.error) {
      enqueueSnackbar(listRes.error.message, { variant: 'error' });
      setList(null);
    } else setList(listRes.data);
    if (!foodRes.error) setFoods(foodRes.data || []);
    if (!nutRes.error) setNutrients(nutRes.data || []);
    if (!measRes.error) setMeasures(measRes.data || []);
  }, [enqueueSnackbar, listId]);

  useEffect(() => {
    load();
  }, [load]);

  const foodById = useMemo(
    () => Object.fromEntries(foods.map((f) => [f.foodId, f])),
    [foods]
  );

  const totals = useMemo(() => {
    if (!list) return {};
    const fakeEntries = (list.items || []).map((item, i) => ({
      entryId: `tmp-${i}`,
      foodId: item.foodId,
      grams: item.grams,
      meal: 'List',
    }));
    const summed = {};
    for (const entry of fakeEntries) {
      const result = calculateFoodEntryNutrients(entry, foodById[entry.foodId], nutrients);
      for (const [code, val] of Object.entries(result?.contributions || {})) {
        if (val == null || Number.isNaN(Number(val))) continue;
        summed[code] = (summed[code] || 0) + Number(val);
      }
    }
    return summed;
  }, [list, foodById, nutrients]);

  const saveItems = async (items, extra = {}) => {
    setSaving(true);
    const res = await api.updateFoodList(listId, { items, ...extra });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    setList(res.data);
    if (typeof refresh === 'function') refresh();
  };

  const addItem = async () => {
    if (!food) {
      enqueueSnackbar('Select a food', { variant: 'warning' });
      return;
    }
    const measure = measures.find((m) => m.foodId === food.foodId);
    const grams = quantityToGrams(quantity, unitId, measure);
    if (grams == null) {
      enqueueSnackbar('Could not convert quantity to grams — pick g/kg/ml or a mapped household unit', {
        variant: 'warning',
      });
      return;
    }
    const items = [
      ...(list.items || []),
      {
        foodId: food.foodId,
        quantity: Number(quantity),
        unitId,
        grams,
        notes: notes || null,
      },
    ];
    await saveItems(items);
    setFood(null);
    setQuantity('1');
    setUnitId('g');
    setNotes('');
    enqueueSnackbar('Item added', { variant: 'success' });
  };

  const removeItem = async (index) => {
    const items = (list.items || []).filter((_, i) => i !== index);
    await saveItems(items);
  };

  const setStatus = async (status) => {
    await saveItems(list.items || [], { status });
    enqueueSnackbar(`Status → ${status}`, { variant: 'success' });
  };

  if (!list) {
    return <Alert severity="info">Loading food list…</Alert>;
  }

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        mb={2}
      >
        <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
          <IconButton onClick={() => navigate('/food-lists')}>
            <ArrowBackIcon />
          </IconButton>
          <Box flex={1} minWidth={0}>
            <Typography variant="h4" component="h1">
              {list.name}
            </Typography>
            <Stack direction="row" spacing={1} mt={0.5} flexWrap="wrap" useFlexGap>
              <Chip size="small" label={list.type} />
              <Chip size="small" label={list.status} color="primary" variant="outlined" />
            </Stack>
          </Box>
        </Stack>
        {canManage && (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            <Button
              size="small"
              onClick={() => setStatus('in_progress')}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Mark in progress
            </Button>
            <Button
              size="small"
              variant="contained"
              onClick={() => setStatus('published')}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Publish list
            </Button>
          </Stack>
        )}
      </Stack>

      {list.description && (
        <Typography variant="body2" color="text.secondary" mb={2}>
          {list.description}
        </Typography>
      )}

      {canManage && (
        <DietCalPanel title="Add food" sx={{ mb: 2 }}>
          <Stack
            className="gi-toolbar"
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', md: 'flex-start' }}
          >
            <Autocomplete
              sx={{ minWidth: { xs: 0, sm: 260 }, width: { xs: '100%', md: 'auto' }, flex: 1 }}
              options={foods}
              getOptionLabel={(o) => o.name || ''}
              value={food}
              onChange={(_, v) => setFood(v)}
              renderInput={(params) => <TextField {...params} label="Food" size="small" />}
            />
            <TextField
              size="small"
              label="Quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              sx={{ width: { xs: '100%', sm: 110 }, minWidth: { xs: 0, sm: 110 } }}
            />
            <FormControl size="small" sx={{ minWidth: { xs: 0, sm: 140 }, width: { xs: '100%', sm: 'auto' } }}>
              <InputLabel>Unit</InputLabel>
              <Select label="Unit" value={unitId} onChange={(e) => setUnitId(e.target.value)}>
                {QUANTITY_UNITS.map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              size="small"
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              sx={{ minWidth: { xs: 0, sm: 140 }, width: { xs: '100%', sm: 'auto' }, flex: { md: 1 } }}
            />
            <Button
              variant="contained"
              onClick={addItem}
              disabled={saving}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Add
            </Button>
          </Stack>
        </DietCalPanel>
      )}

      <DietCalPanel title="List items" sx={{ mb: 2 }}>
        <TableContainer className="table-scroll">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Food</TableCell>
                <TableCell>Qty</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell align="right">Grams</TableCell>
                <TableCell>Notes</TableCell>
                {canManage && <TableCell width={48} />}
              </TableRow>
            </TableHead>
            <TableBody>
              {(list.items || []).map((item, index) => (
                <TableRow key={`${item.foodId}-${index}`}>
                  <TableCell>{foodById[item.foodId]?.name || item.foodId}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{item.unitId}</TableCell>
                  <TableCell align="right">{item.grams}</TableCell>
                  <TableCell>{item.notes || '—'}</TableCell>
                  {canManage && (
                    <TableCell>
                      <IconButton size="small" onClick={() => removeItem(index)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {!(list.items || []).length && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Typography variant="body2" color="text.secondary">
                      No items yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </DietCalPanel>

      <DietCalPanel title="Nutrient totals (list)">
        <Box
          sx={{
            display: 'grid',
            gap: 1.5,
            gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              sm: 'repeat(3, minmax(0, 1fr))',
              md: 'repeat(4, minmax(0, 1fr))',
            },
          }}
        >
          {PREVIEW.map((code) => {
            const meta = nutrients.find((n) => n.code === code);
            return (
              <Box key={code} sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {meta?.name || code}
                </Typography>
                <Typography fontWeight={600}>
                  {formatNutrientValue(totals[code], meta?.unit)}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </DietCalPanel>
    </Box>
  );
}
