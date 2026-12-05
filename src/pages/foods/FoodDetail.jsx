import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import { formatNutrientValue } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import FoodFormDialog from './FoodFormDialog';

export default function FoodDetail() {
  const { foodId } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const {
    foods = [],
    nutrients = [],
    foodGroups = [],
    measures = [],
    meta = {},
  } = useData();
  const canManage = can(role, 'manage_foods');
  const [editOpen, setEditOpen] = useState(false);

  const food = useMemo(
    () => foods.find((f) => f.foodId === foodId) || null,
    [foods, foodId]
  );

  const group = useMemo(
    () => foodGroups.find((g) => g.id === food?.foodGroupId),
    [foodGroups, food]
  );

  const foodMeasures = useMemo(
    () => (measures || []).filter((m) => m.foodId === foodId),
    [measures, foodId]
  );

  const sortedNutrients = useMemo(
    () => [...nutrients].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [nutrients]
  );

  const missing = useMemo(() => {
    if (!food?.nutrients) return sortedNutrients.map((n) => n.code);
    return sortedNutrients
      .filter((n) => {
        const cell = food.nutrients[n.code];
        return !cell || cell.missing || cell.value === null || cell.value === undefined;
      })
      .map((n) => n.code);
  }, [food, sortedNutrients]);

  if (!food) {
    return (
      <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%', minWidth: 0 }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Food not found ({foodId}).
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/foods')}>
          Back to foods
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%', minWidth: 0 }}>
      <PageHeader
        title={food.name}
        subtitle={`${food.code} · ${group?.name || food.foodGroupId || '—'} · Source ${food.source || '—'} · v${food.sourceVersion || meta.referenceVersion || '—'}`}
        breadcrumbs={[
          { label: 'Reference Foods', to: '/foods' },
          { label: food.name },
        ]}
        actions={
          <>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/foods')}>
              Back
            </Button>
            {canManage && (
              <Button variant="contained" startIcon={<EditIcon />} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            )}
          </>
        }
      />

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={2}>
        <Chip label={food.code} size="small" />
        <Chip label={group?.name || food.foodGroupId} size="small" variant="outlined" />
        <Chip label={food.status || 'approved'} size="small" color="success" variant="outlined" />
      </Stack>

      {(food.aliases || []).length > 0 && (
        <Typography variant="body2" color="text.secondary" mb={2}>
          Aliases: {(food.aliases || []).join(', ')}
        </Typography>
      )}

      {missing.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Missing nutrient values ({missing.length})
          </Typography>
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
            {missing.map((code) => {
              const n = nutrients.find((x) => x.code === code);
              return (
                <Chip
                  key={code}
                  size="small"
                  color="warning"
                  variant="outlined"
                  label={n?.shortName || code}
                />
              );
            })}
          </Stack>
        </Paper>
      )}

      <Typography variant="h6" gutterBottom>
        Nutrient composition (per 100 g edible)
      </Typography>
      <TableContainer className="table-scroll" component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nutrient</TableCell>
              <TableCell>Code</TableCell>
              <TableCell align="right">Value</TableCell>
              <TableCell>Unit</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedNutrients.map((n) => {
              const cell = food.nutrients?.[n.code];
              const isMissing =
                !cell || cell.missing || cell.value === null || cell.value === undefined;
              return (
                <TableRow key={n.code}>
                  <TableCell>{n.name}</TableCell>
                  <TableCell>{n.code}</TableCell>
                  <TableCell align="right">
                    {formatNutrientValue(isMissing ? null : cell.value, {
                      decimals: n.unitShort === 'kcal' ? 0 : 2,
                      missing: isMissing,
                    })}
                  </TableCell>
                  <TableCell>{n.unitShort}</TableCell>
                  <TableCell>
                    {isMissing ? (
                      <Chip size="small" label="Missing" color="warning" />
                    ) : (
                      <Chip size="small" label="Present" color="success" variant="outlined" />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" gutterBottom>
        Household measures
      </Typography>
      <TableContainer className="table-scroll" component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Measure</TableCell>
              <TableCell>Unit type</TableCell>
              <TableCell align="right">Edible grams</TableCell>
              <TableCell align="right">Multiplier</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {foodMeasures.length === 0 && (
              <TableRow>
                <TableCell colSpan={4}>
                  <Typography color="text.secondary" align="center" py={2}>
                    No household measures defined for this food.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {foodMeasures.map((m) => (
              <TableRow key={m.measureId}>
                <TableCell>{m.name}</TableCell>
                <TableCell>{m.unitType}</TableCell>
                <TableCell align="right">{m.edibleGrams}</TableCell>
                <TableCell align="right">{m.multiplier ?? 1}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Divider sx={{ my: 3 }} />
      <Typography variant="caption" color="text.secondary" display="block">
        Food ID: {food.foodId} · Source: {food.source} · Version:{' '}
        {food.sourceVersion || meta.referenceVersion}
      </Typography>

      <FoodFormDialog open={editOpen} onClose={() => setEditOpen(false)} food={food} />
    </Box>
  );
}
