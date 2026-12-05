import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import {
  aggregateNutrients,
  calculateFoodEntryNutrients,
  calculateFoodGroupGrams,
} from '../../services/calculation.js';
import { can } from '../../utils/permissions.js';
import { formatNutrientValue } from '../../utils/formatters.js';

export default function BasketDetail() {
  const { id: basketId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [basket, setBasket] = useState(null);
  const [foods, setFoods] = useState([]);
  const [nutrients, setNutrients] = useState([]);
  const [foodGroups, setFoodGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [grams, setGrams] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [nameEdit, setNameEdit] = useState('');

  const canManage = can(role, 'manage_baskets');

  const load = useCallback(async () => {
    setLoading(true);
    const [basketRes, foodRes, nutRes, groupRes] = await Promise.all([
      api.getBasket(basketId),
      api.getFoods({ status: 'approved' }),
      api.getNutrients(),
      api.getFoodGroups(),
    ]);
    if (basketRes.error) {
      enqueueSnackbar(basketRes.error.message, { variant: 'error' });
      setBasket(null);
    } else {
      setBasket(basketRes.data);
      setNameEdit(basketRes.data.name || '');
    }
    if (!foodRes.error) setFoods(foodRes.data || []);
    if (!nutRes.error) setNutrients(nutRes.data || []);
    if (!groupRes.error) setFoodGroups(groupRes.data || []);
    setLoading(false);
  }, [basketId, enqueueSnackbar]);

  useEffect(() => {
    load();
  }, [load]);

  const foodById = useMemo(
    () => Object.fromEntries(foods.map((f) => [f.foodId, f])),
    [foods]
  );

  const entriesAsFood = useMemo(
    () => (basket?.items || []).map((item) => ({ foodId: item.foodId, grams: item.grams })),
    [basket]
  );

  const nutrientAgg = useMemo(() => {
    const contributions = entriesAsFood.map((entry) =>
      calculateFoodEntryNutrients(entry, foodById[entry.foodId], nutrients)
    );
    return aggregateNutrients(contributions);
  }, [entriesAsFood, foodById, nutrients]);

  const groupGrams = useMemo(
    () => calculateFoodGroupGrams(entriesAsFood, foods, foodGroups),
    [entriesAsFood, foods, foodGroups]
  );

  const keyNutrients = useMemo(
    () =>
      nutrients.filter((n) =>
        ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FE', 'CA', 'VITA', 'VITC'].includes(n.code)
      ),
    [nutrients]
  );

  const persistItems = async (items) => {
    setSaving(true);
    const res = await api.updateBasket(basketId, { items });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return false;
    }
    setBasket(res.data);
    if (typeof refresh === 'function') await refresh();
    return true;
  };

  const handleAdd = async () => {
    if (!selectedFood) {
      setFormError('Select a food');
      return;
    }
    const g = Number(grams);
    if (!grams || Number.isNaN(g) || g <= 0) {
      setFormError('Enter a positive quantity in grams');
      return;
    }
    setFormError('');
    const items = [...(basket.items || []), { foodId: selectedFood.foodId, grams: g }];
    const ok = await persistItems(items);
    if (ok) {
      enqueueSnackbar('Item added', { variant: 'success' });
      setAddOpen(false);
      setSelectedFood(null);
      setGrams('');
    }
  };

  const handleUpdateGrams = async (index, value) => {
    const g = Number(value);
    if (Number.isNaN(g) || g <= 0) {
      enqueueSnackbar('Quantity must be positive', { variant: 'error' });
      return;
    }
    const items = (basket.items || []).map((item, i) =>
      i === index ? { ...item, grams: g } : item
    );
    const ok = await persistItems(items);
    if (ok) enqueueSnackbar('Quantity updated', { variant: 'success' });
  };

  const handleRemove = async (index) => {
    const items = (basket.items || []).filter((_, i) => i !== index);
    const ok = await persistItems(items);
    if (ok) enqueueSnackbar('Item removed', { variant: 'success' });
  };

  const saveName = async () => {
    if (!nameEdit.trim()) {
      enqueueSnackbar('Name is required', { variant: 'error' });
      return;
    }
    setSaving(true);
    const res = await api.updateBasket(basketId, { name: nameEdit.trim() });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    setBasket(res.data);
    enqueueSnackbar('Basket renamed', { variant: 'success' });
    if (typeof refresh === 'function') await refresh();
  };

  if (loading) return <Alert severity="info">Loading basket…</Alert>;

  if (!basket) {
    return (
      <Alert
        severity="warning"
        action={
          <Button color="inherit" size="small" onClick={() => navigate('/baskets')}>
            Back
          </Button>
        }
      >
        Basket not found.
      </Alert>
    );
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" mb={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/baskets')}>
          Baskets
        </Button>
      </Stack>

      <Stack spacing={1} mb={3}>
        <Typography variant="h4" component="h1">
          {basket.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {basket.basketId} · Project {basket.projectId}
        </Typography>
        {canManage && (
          <Stack
            className="gi-toolbar"
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ maxWidth: { sm: 480 }, width: '100%' }}
          >
            <TextField
              size="small"
              label="Rename"
              value={nameEdit}
              onChange={(e) => setNameEdit(e.target.value)}
              fullWidth
              sx={{ minWidth: { xs: 0, sm: 200 } }}
            />
            <Button
              variant="outlined"
              onClick={saveName}
              disabled={saving}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Save
            </Button>
          </Stack>
        )}
      </Stack>

      <Stack spacing={3}>
        <Box>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1}
            mb={1}
          >
            <Typography variant="h6">Basket items</Typography>
            {canManage && (
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={() => {
                  setSelectedFood(null);
                  setGrams('');
                  setFormError('');
                  setAddOpen(true);
                }}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                Add food
              </Button>
            )}
          </Stack>
          {(basket.items || []).length === 0 ? (
            <Alert severity="info">No items in this basket yet.</Alert>
          ) : (
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 560 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Food</TableCell>
                    <TableCell>Group</TableCell>
                    <TableCell align="right">Qty (g)</TableCell>
                    {canManage && <TableCell align="right">Actions</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(basket.items || []).map((item, index) => {
                    const food = foodById[item.foodId];
                    const group = foodGroups.find((g) => g.id === food?.foodGroupId);
                    return (
                      <TableRow key={`${item.foodId}-${index}`}>
                        <TableCell>{food?.name || item.foodId}</TableCell>
                        <TableCell>{group?.name || '—'}</TableCell>
                        <TableCell align="right">
                          {canManage ? (
                            <TextField
                              size="small"
                              type="number"
                              defaultValue={item.grams}
                              sx={{ width: 110 }}
                              onBlur={(e) => {
                                if (Number(e.target.value) !== Number(item.grams)) {
                                  handleUpdateGrams(index, e.target.value);
                                }
                              }}
                            />
                          ) : (
                            item.grams
                          )}
                        </TableCell>
                        {canManage && (
                          <TableCell align="right">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleRemove(index)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        <Box>
          <Typography variant="h6" mb={1}>
            Nutrient totals
          </Typography>
          {(basket.items || []).length === 0 ? (
            <Alert severity="info">Add foods to calculate nutrients.</Alert>
          ) : (
            <>
              {nutrientAgg.incomplete && (
                <Alert severity="warning" sx={{ mb: 1 }}>
                  Some nutrient values are missing and are not treated as zero.
                </Alert>
              )}
              <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 400 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Nutrient</TableCell>
                      <TableCell align="right">Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {keyNutrients.map((n) => (
                      <TableRow key={n.code}>
                        <TableCell>
                          {n.name} ({n.unitShort})
                        </TableCell>
                        <TableCell align="right">
                          {formatNutrientValue(nutrientAgg.totals[n.code], {
                            missing: !!nutrientAgg.incompleteByCode?.[n.code],
                          })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </Box>

        <Box>
          <Typography variant="h6" mb={1}>
            Food group grams
          </Typography>
          {(basket.items || []).length === 0 ? (
            <Alert severity="info">No food-group totals yet.</Alert>
          ) : (
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 400 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Food group</TableCell>
                    <TableCell align="right">Grams</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {Object.values(groupGrams)
                    .filter((g) => g.grams > 0)
                    .sort((a, b) => b.grams - a.grams)
                    .map((g) => (
                      <TableRow key={g.foodGroupId}>
                        <TableCell>{g.name}</TableCell>
                        <TableCell align="right">{g.grams.toFixed(0)}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </Stack>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add food to basket</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <Autocomplete
              options={foods}
              getOptionLabel={(o) => `${o.name} (${o.code})`}
              value={selectedFood}
              onChange={(_, value) => setSelectedFood(value)}
              renderInput={(params) => <TextField {...params} label="Food" />}
            />
            <TextField
              label="Quantity (grams)"
              type="number"
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
              fullWidth
            />
            {formError && <Alert severity="error">{formError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAdd} disabled={saving}>
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
