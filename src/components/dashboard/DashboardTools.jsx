import { useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  FormControl,
  Grid,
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
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useData } from '../../context/DataContext.jsx';
import { convertMeasureToEdibleGrams } from '../../utils/measures.js';
import { formatNutrientValue } from '../../utils/formatters.js';
import { calculateRecipeNutrients } from '../../services/calculation.js';

const LOOKUP_CODES = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'CA', 'FE', 'VITC'];

export default function DashboardTools({ compact = false }) {
  const { foods = [], recipes = [], measures = [], nutrients = [] } = useData();
  const [queryFood, setQueryFood] = useState(null);
  const [measureFoodId, setMeasureFoodId] = useState('');
  const [measureId, setMeasureId] = useState('');
  const [quantity, setQuantity] = useState(1);

  const options = useMemo(() => {
    const foodOpts = foods.map((f) => ({
      id: f.foodId,
      label: f.name,
      kind: 'food',
      nutrients: f.nutrients || {},
    }));
    const recipeOpts = recipes.map((r) => {
      const calc = calculateRecipeNutrients(r, foods, nutrients);
      const nutrientsMap = {};
      for (const code of LOOKUP_CODES) {
        const value = calc.per100g?.[code];
        nutrientsMap[code] = { value, missing: value == null };
      }
      return {
        id: r.recipeId,
        label: `${r.name} (recipe)`,
        kind: 'recipe',
        nutrients: nutrientsMap,
      };
    });
    return [...foodOpts, ...recipeOpts];
  }, [foods, recipes, nutrients]);

  const nutrientByCode = useMemo(
    () => Object.fromEntries(nutrients.map((n) => [n.code, n])),
    [nutrients]
  );

  const lookupRows = useMemo(() => {
    if (!queryFood) return [];
    return LOOKUP_CODES.map((code) => {
      const cell = queryFood.nutrients?.[code];
      const meta = nutrientByCode[code];
      const missing = !cell || cell.missing || cell.value == null;
      return {
        code,
        name: meta?.name || meta?.shortName || code,
        unit: meta?.unit || '',
        value: missing ? null : cell.value,
      };
    });
  }, [queryFood, nutrientByCode]);

  const foodMeasures = useMemo(
    () => measures.filter((m) => m.foodId === measureFoodId),
    [measures, measureFoodId]
  );

  const selectedMeasure = foodMeasures.find((m) => m.measureId === measureId) || null;
  const conversion = selectedMeasure
    ? convertMeasureToEdibleGrams(selectedMeasure, quantity)
    : null;

  const foodsWithMeasures = useMemo(() => {
    const ids = new Set(measures.map((m) => m.foodId));
    return foods.filter((f) => ids.has(f.foodId));
  }, [foods, measures]);

  return (
    <Grid container spacing={2} sx={{ mb: 3, width: '100%', minWidth: 0 }}>
      <Grid size={{ xs: 12, md: compact ? 12 : 6 }} sx={{ minWidth: 0 }}>
        <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, height: '100%', minWidth: 0 }}>
          <Typography variant="h6" sx={{ mb: 0.5 }}>
            Quick nutrient lookup
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Search a food or recipe and view its nutrient composition without starting an evaluation.
          </Typography>
          <Autocomplete
            options={options}
            value={queryFood}
            onChange={(_, value) => setQueryFood(value)}
            getOptionLabel={(opt) => opt?.label || ''}
            renderInput={(params) => <TextField {...params} label="Search food or recipe" />}
            sx={{ mb: 1.5 }}
          />
          {queryFood ? (
            <TableContainer className="table-scroll">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Nutrient</TableCell>
                    <TableCell align="right">Per 100 g</TableCell>
                    <TableCell>Unit</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lookupRows.map((row) => (
                    <TableRow key={row.code}>
                      <TableCell>{row.name}</TableCell>
                      <TableCell align="right">
                        {row.value == null ? 'Missing' : formatNutrientValue(row.value, { decimals: 1 })}
                      </TableCell>
                      <TableCell>{row.unit || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Choose a food or recipe to see composition.
            </Typography>
          )}
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, md: compact ? 12 : 6 }} sx={{ minWidth: 0 }}>
        <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, height: '100%', minWidth: 0 }}>
          <Typography variant="h6" sx={{ mb: 0.5 }}>
            Household measure converter
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Convert a household measure for a selected food into equivalent edible grams.
          </Typography>
          <Stack spacing={1.5}>
            <FormControl size="small" fullWidth>
              <InputLabel id="conv-food">Food</InputLabel>
              <Select
                labelId="conv-food"
                label="Food"
                value={measureFoodId}
                onChange={(e) => {
                  setMeasureFoodId(e.target.value);
                  setMeasureId('');
                }}
              >
                {foodsWithMeasures.map((f) => (
                  <MenuItem key={f.foodId} value={f.foodId}>
                    {f.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" fullWidth disabled={!measureFoodId}>
              <InputLabel id="conv-measure">Household measure</InputLabel>
              <Select
                labelId="conv-measure"
                label="Household measure"
                value={measureId}
                onChange={(e) => setMeasureId(e.target.value)}
              >
                {foodMeasures.map((m) => (
                  <MenuItem key={m.measureId} value={m.measureId}>
                    {m.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              size="small"
              type="number"
              label="Quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              inputProps={{ min: 0.1, step: 0.5 }}
              fullWidth
            />
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: 'success.light',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              {conversion?.ok ? (
                <>
                  <Typography sx={{ fontWeight: 750, color: 'secondary.dark' }}>
                    {conversion.edibleGrams} g edible
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {conversion.formula}
                  </Typography>
                </>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {conversion?.error || 'Select a food, measure, and quantity.'}
                </Typography>
              )}
            </Box>
          </Stack>
        </Paper>
      </Grid>
    </Grid>
  );
}
