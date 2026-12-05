import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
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
import { calculateRecipeNutrients } from '../../services/calculation.js';
import { can } from '../../utils/permissions.js';
import { formatNutrientValue } from '../../utils/formatters.js';

export default function RecipeDetail() {
  const { id: recipeId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [recipe, setRecipe] = useState(null);
  const [foods, setFoods] = useState([]);
  const [nutrients, setNutrients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [grams, setGrams] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const canManage = can(role, 'manage_recipes');

  const load = useCallback(async () => {
    setLoading(true);
    const [recipeRes, foodRes, nutRes] = await Promise.all([
      api.getRecipe(recipeId),
      api.getFoods({ status: 'approved' }),
      api.getNutrients(),
    ]);
    if (recipeRes.error) {
      enqueueSnackbar(recipeRes.error.message, { variant: 'error' });
      setRecipe(null);
    } else {
      setRecipe(recipeRes.data);
    }
    if (!foodRes.error) setFoods(foodRes.data || []);
    if (!nutRes.error) setNutrients(nutRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar, recipeId]);

  useEffect(() => {
    load();
  }, [load]);

  const foodById = useMemo(
    () => Object.fromEntries(foods.map((f) => [f.foodId, f])),
    [foods]
  );

  const calc = useMemo(() => {
    if (!recipe) return null;
    return calculateRecipeNutrients(recipe, foods, nutrients);
  }, [recipe, foods, nutrients]);

  const keyNutrients = useMemo(
    () =>
      nutrients.filter((n) =>
        ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'FE', 'CA', 'VITC', 'VITA'].includes(
          n.code
        )
      ),
    [nutrients]
  );

  const persistIngredients = async (ingredients, extraPatch = {}) => {
    setSaving(true);
    const res = await api.updateRecipe(recipeId, { ingredients, ...extraPatch });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return false;
    }
    setRecipe(res.data);
    if (typeof refresh === 'function') await refresh();
    return true;
  };

  const handleAddIngredient = async () => {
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
    const ingredients = [
      ...(recipe.ingredients || []),
      { foodId: selectedFood.foodId, grams: g },
    ];
    const ok = await persistIngredients(ingredients);
    if (ok) {
      enqueueSnackbar('Ingredient added', { variant: 'success' });
      setAddOpen(false);
      setSelectedFood(null);
      setGrams('');
    }
  };

  const handleUpdateGrams = async (index, value) => {
    const g = Number(value);
    if (Number.isNaN(g) || g <= 0) {
      enqueueSnackbar('Quantity must be a positive number', { variant: 'error' });
      return;
    }
    const ingredients = (recipe.ingredients || []).map((ing, i) =>
      i === index ? { ...ing, grams: g } : ing
    );
    const ok = await persistIngredients(ingredients);
    if (ok) enqueueSnackbar('Quantity updated', { variant: 'success' });
  };

  const handleRemove = async (index) => {
    const ingredients = (recipe.ingredients || []).filter((_, i) => i !== index);
    const ok = await persistIngredients(ingredients);
    if (ok) enqueueSnackbar('Ingredient removed', { variant: 'success' });
  };

  const handlePublishToggle = async (checked) => {
    const status = checked ? 'published' : 'draft';
    setSaving(true);
    const res = await api.updateRecipe(recipeId, { status });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    setRecipe(res.data);
    enqueueSnackbar(checked ? 'Recipe published' : 'Recipe set to draft', {
      variant: 'success',
    });
    if (typeof refresh === 'function') await refresh();
  };

  const handleRequestReferencePublish = async () => {
    setSaving(true);
    const res = await api.requestRecipePublish(recipeId);
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Publish-to-reference request submitted for admin approval', {
      variant: 'success',
    });
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  if (loading) return <Alert severity="info">Loading recipe…</Alert>;

  if (!recipe) {
    return (
      <Alert
        severity="warning"
        action={
          <Button color="inherit" size="small" onClick={() => navigate('/recipes')}>
            Back
          </Button>
        }
      >
        Recipe not found.
      </Alert>
    );
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" mb={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/recipes')}>
          Recipes
        </Button>
      </Stack>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        spacing={2}
        mb={3}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="h4" component="h1">
              {recipe.name}
            </Typography>
            <Chip
              size="small"
              label={recipe.status}
              color={recipe.status === 'published' ? 'success' : 'warning'}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {recipe.recipeId}
            {recipe.projectId ? ` · Project ${recipe.projectId}` : ''}
            {calc
              ? ` · Raw ingredients ${calc.totalIngredientGrams.toFixed(0)} g · Cooked ${calc.finalCookedWeightGrams.toFixed(0)} g`
              : ''}
          </Typography>
        </Box>
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          flexWrap="wrap"
          useFlexGap
          sx={{ width: { xs: '100%', md: 'auto' } }}
        >
          {canManage && (
            <FormControlLabel
              control={
                <Switch
                  checked={recipe.status === 'published'}
                  onChange={(e) => handlePublishToggle(e.target.checked)}
                  disabled={saving}
                />
              }
              label="Published"
            />
          )}
          {canManage && recipe.status === 'published' && !recipe.publishedAsFoodId && (
            <Button
              variant="outlined"
              size="small"
              disabled={saving || recipe.publishRequested}
              onClick={handleRequestReferencePublish}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {recipe.publishRequested
                ? 'Publish request pending'
                : 'Publish to reference foods'}
            </Button>
          )}
          {recipe.publishedAsFoodId && (
            <Chip
              size="small"
              color="success"
              label={`In food bank: ${recipe.publishedAsFoodId}`}
              onClick={() => navigate(`/foods/${recipe.publishedAsFoodId}`)}
            />
          )}
        </Stack>
      </Stack>

      <Stack spacing={3}>
        <Box>
          <Typography variant="h6" mb={1}>
            Cooked yield & servings
          </Typography>
          <Alert severity="info" sx={{ mb: 1.5 }}>
            Raw ingredient weight is not assumed equal to final cooked weight. Cooking yield and
            retention factors are illustrative until research-validated values are supplied.
          </Alert>
          <Stack
            className="gi-toolbar"
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            mb={1}
          >
            <TextField
              size="small"
              type="number"
              label="Final cooked weight (g)"
              value={recipe.finalCookedWeightGrams ?? ''}
              disabled={!canManage}
              sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', sm: 'auto' } }}
              onBlur={(e) => {
                const v = e.target.value === '' ? null : Number(e.target.value);
                if (v !== recipe.finalCookedWeightGrams) {
                  persistIngredients(recipe.ingredients || [], {
                    finalCookedWeightGrams: v,
                  });
                }
              }}
              onChange={(e) =>
                setRecipe((r) => ({
                  ...r,
                  finalCookedWeightGrams: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
              helperText="Leave blank to assume cooked = raw (flagged)"
            />
            <TextField
              size="small"
              type="number"
              label="Serving size (g)"
              value={recipe.servingSizeGrams ?? ''}
              disabled={!canManage}
              sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
              onBlur={(e) => {
                const v = e.target.value === '' ? null : Number(e.target.value);
                if (v !== recipe.servingSizeGrams) {
                  persistIngredients(recipe.ingredients || [], {
                    servingSizeGrams: v,
                  });
                }
              }}
              onChange={(e) =>
                setRecipe((r) => ({
                  ...r,
                  servingSizeGrams: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
            />
            <TextField
              size="small"
              type="number"
              label="Retention factor"
              value={recipe.nutrientRetentionFactor ?? ''}
              disabled={!canManage}
              inputProps={{ min: 0, max: 1, step: 0.01 }}
              sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
              onBlur={(e) => {
                const v = e.target.value === '' ? null : Number(e.target.value);
                if (v !== recipe.nutrientRetentionFactor) {
                  persistIngredients(recipe.ingredients || [], {
                    nutrientRetentionFactor: v,
                  });
                }
              }}
              onChange={(e) =>
                setRecipe((r) => ({
                  ...r,
                  nutrientRetentionFactor: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
              helperText="1.0 = no cooking loss"
            />
          </Stack>
          {calc && (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip
                size="small"
                label={`Yield ${calc.yieldPercent ?? '—'}%${calc.yieldAssumed ? ' (assumed)' : ''}`}
              />
              <Chip
                size="small"
                label={`Retention ×${calc.retentionFactor}${calc.retentionAssumed ? ' (assumed)' : ''}`}
              />
              {recipe.yieldNotes && <Chip size="small" variant="outlined" label={recipe.yieldNotes} />}
            </Stack>
          )}
        </Box>

        <Box>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1}
            mb={1}
          >
            <Typography variant="h6">Ingredients</Typography>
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
                Add ingredient
              </Button>
            )}
          </Stack>

          {(recipe.ingredients || []).length === 0 ? (
            <Alert severity="info">No ingredients yet. Map foods and quantities to calculate nutrients.</Alert>
          ) : (
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 720 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Food</TableCell>
                    <TableCell>Code</TableCell>
                    <TableCell align="right">Qty (g)</TableCell>
                    {keyNutrients.slice(0, 4).map((n) => (
                      <TableCell key={n.code} align="right">
                        {n.shortName}
                      </TableCell>
                    ))}
                    {canManage && <TableCell align="right">Actions</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(recipe.ingredients || []).map((ing, index) => {
                    const food = foodById[ing.foodId];
                    const contrib = calc?.ingredients?.[index];
                    return (
                      <TableRow key={`${ing.foodId}-${index}`}>
                        <TableCell>{food?.name || ing.foodId}</TableCell>
                        <TableCell>{food?.code || '—'}</TableCell>
                        <TableCell align="right">
                          {canManage ? (
                            <TextField
                              size="small"
                              type="number"
                              defaultValue={ing.grams}
                              sx={{ width: 100 }}
                              onBlur={(e) => {
                                if (Number(e.target.value) !== Number(ing.grams)) {
                                  handleUpdateGrams(index, e.target.value);
                                }
                              }}
                            />
                          ) : (
                            ing.grams
                          )}
                        </TableCell>
                        {keyNutrients.slice(0, 4).map((n) => (
                          <TableCell key={n.code} align="right">
                            {formatNutrientValue(contrib?.contributions?.[n.code], {
                              missing: contrib?.missingNutrientCodes?.includes(n.code),
                            })}
                          </TableCell>
                        ))}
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
            Aggregated nutrients (traceable)
          </Typography>
          {!calc || (recipe.ingredients || []).length === 0 ? (
            <Alert severity="info">Add ingredients to see nutrient totals.</Alert>
          ) : (
            <>
              {calc.incomplete && (
                <Alert severity="warning" sx={{ mb: 1 }}>
                  Incomplete nutrient coverage. Missing codes shown as — (never zero-filled).
                  {calc.affectedFoodsByNutrient &&
                    ` Affected foods: ${Object.values(calc.affectedFoodsByNutrient)
                      .flat()
                      .filter((v, i, a) => a.indexOf(v) === i)
                      .slice(0, 6)
                      .join(', ')}`}
                </Alert>
              )}
              <Alert severity="info" sx={{ mb: 1 }} variant="outlined">
                {calc.yieldDisclaimer} {calc.retentionDisclaimer}
              </Alert>
              <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 640 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Nutrient</TableCell>
                      <TableCell align="right">Recipe total</TableCell>
                      <TableCell align="right">Per 100 g cooked</TableCell>
                      <TableCell align="right">Per serving</TableCell>
                      <TableCell align="right">Records</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {keyNutrients.map((n) => (
                      <TableRow key={n.code}>
                        <TableCell>
                          {n.name} ({n.unitShort})
                        </TableCell>
                        <TableCell align="right">
                          {formatNutrientValue(calc.totals[n.code], {
                            missing: !!calc.incompleteByCode?.[n.code],
                          })}
                        </TableCell>
                        <TableCell align="right">
                          {formatNutrientValue(calc.per100g[n.code], {
                            missing: !!calc.incompleteByCode?.[n.code],
                          })}
                        </TableCell>
                        <TableCell align="right">
                          {calc.perServing
                            ? formatNutrientValue(calc.perServing[n.code], {
                                missing: !!calc.incompleteByCode?.[n.code],
                              })
                            : '—'}
                        </TableCell>
                        <TableCell align="right">
                          {calc.contributingRecordCountByCode?.[n.code] ?? 0}/
                          {calc.recordCount ?? 0}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </Box>
      </Stack>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Map food ingredient</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <Autocomplete
              options={foods}
              getOptionLabel={(o) => `${o.name} (${o.code})`}
              value={selectedFood}
              onChange={(_, value) => setSelectedFood(value)}
              renderInput={(params) => (
                <TextField {...params} label="Food" placeholder="Search foods" />
              )}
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
          <Button variant="contained" onClick={handleAddIngredient} disabled={saving}>
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
