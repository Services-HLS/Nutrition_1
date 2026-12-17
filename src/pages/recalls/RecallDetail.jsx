import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DownloadIcon from '@mui/icons-material/Download';
import { useData } from '../../context/DataContext';
import { formatDate, formatNutrientValue, downloadText } from '../../utils/formatters';
import {
  calculateRecallSummary,
  stampCalculation,
} from '../../services/calculation';
import PageHeader from '../../components/common/PageHeader';

const KEY_CODES = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'CA', 'FE', 'ZN', 'VITC', 'VITA', 'FOL'];

export default function RecallDetail() {
  const { recallId } = useParams();
  const navigate = useNavigate();
  const {
    recalls = [],
    foodEntries = [],
    foods = [],
    nutrients = [],
    foodGroups = [],
    projects = [],
    participants = [],
    settings = {},
    meta = {},
  } = useData();

  const mealOrder = settings?.app?.defaultMealOrder || ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

  const recall = useMemo(
    () => recalls.find((r) => r.recallId === recallId) || null,
    [recalls, recallId]
  );

  const entries = useMemo(
    () => foodEntries.filter((e) => e.recallId === recallId),
    [foodEntries, recallId]
  );

  const foodById = useMemo(() => Object.fromEntries(foods.map((f) => [f.foodId, f])), [foods]);
  const groupById = useMemo(
    () => Object.fromEntries(foodGroups.map((g) => [g.id, g])),
    [foodGroups]
  );
  const nutrientByCode = useMemo(
    () => Object.fromEntries(nutrients.map((n) => [n.code, n])),
    [nutrients]
  );

  const summary = useMemo(() => {
    if (!recall) return null;
    return stampCalculation(
      calculateRecallSummary(recall, entries, foods, nutrients, mealOrder),
      meta.referenceVersion || settings?.app?.referenceVersion
    );
  }, [recall, entries, foods, nutrients, mealOrder, meta, settings]);

  const project = projects.find((p) => p.id === recall?.projectId);
  const participant = participants.find((p) => p.participantId === recall?.participantId);

  const exportJson = () => {
    if (!summary) return;
    downloadText(
      JSON.stringify({ recall, entries, summary }, null, 2),
      `${recallId}-nutrient-summary.json`,
      'application/json;charset=utf-8'
    );
  };

  const exportCsv = () => {
    if (!summary) return;
    const header = ['meal', 'food', 'grams', ...KEY_CODES];
    const lines = [header.join(',')];
    for (const meal of mealOrder) {
      const mealEntries = entries.filter((e) => e.meal === meal);
      for (const entry of mealEntries) {
        const food = foodById[entry.foodId];
        const calc = summary.meals?.[meal]?.entries?.find((c) => c.foodId === entry.foodId && c.grams === entry.grams);
        const row = [
          meal,
          `"${(food?.name || entry.foodId).replace(/"/g, '""')}"`,
          entry.grams,
          ...KEY_CODES.map((code) => {
            const v = calc?.contributions?.[code];
            return v === null || v === undefined ? '' : Number(v).toFixed(2);
          }),
        ];
        lines.push(row.join(','));
      }
    }
    downloadText(lines.join('\n'), `${recallId}-item-nutrients.csv`, 'text/csv;charset=utf-8');
  };

  if (!recall) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">Recall not found ({recallId}).</Alert>
        <Button sx={{ mt: 2 }} onClick={() => navigate('/recalls')}>
          Back to recalls
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title={`Recall ${recall.recallId}`}
        subtitle={`${participant?.name || recall.participantId} · ${formatDate(recall.date)} · Seq ${recall.sequence}`}
        backFallback="/recalls"
        breadcrumbs={[
          { label: 'Recalls', to: '/recalls' },
          { label: recall.recallId },
        ]}
        actions={
          <>
            <Button startIcon={<EditIcon />} onClick={() => navigate(`/recalls/${recallId}/entry`)}>
              Edit foods
            </Button>
            <Button startIcon={<DownloadIcon />} onClick={exportCsv}>
              Export CSV
            </Button>
            <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportJson}>
              Export JSON
            </Button>
          </>
        }
      />

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={2}>
        <Chip label={project?.name || recall.projectId} />
        <Chip label={recall.status} color={recall.status === 'complete' ? 'success' : 'warning'} variant="outlined" />
        <Chip label={`${entries.length} food items`} variant="outlined" />
        {summary?.incomplete && (
          <Chip label="Incomplete nutrients" color="warning" />
        )}
      </Stack>

      {summary?.incomplete && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Incomplete flags: {summary.missingNutrientCodes?.join(', ')}. Missing values are never
          coerced to zero.
        </Alert>
      )}

      <Typography variant="h6" gutterBottom>
        Meal-wise summary
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2,
          mb: 3,
        }}
      >
        {mealOrder.map((meal) => {
          const mealSum = summary?.meals?.[meal];
          return (
            <Paper key={meal} variant="outlined" sx={{ p: 2 }}>
              <Stack direction="row" justifyContent="space-between" mb={1}>
                <Typography fontWeight={600}>{meal}</Typography>
                <Chip size="small" label={`${mealSum?.entryCount || 0} items`} />
              </Stack>
              {(mealSum?.entryCount || 0) === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No items
                </Typography>
              ) : (
                <Stack spacing={0.5}>
                  {KEY_CODES.slice(0, 6).map((code) => {
                    const n = nutrientByCode[code];
                    const missing = mealSum.missingNutrientCodes?.includes(code);
                    return (
                      <Stack key={code} direction="row" justifyContent="space-between">
                        <Typography variant="body2">{n?.shortName || code}</Typography>
                        <Typography variant="body2">
                          {formatNutrientValue(missing ? null : mealSum.totals?.[code], {
                            unitShort: n?.unitShort,
                            missing,
                            decimals: code === 'ENERC' ? 0 : 1,
                          })}
                        </Typography>
                      </Stack>
                    );
                  })}
                  {mealSum.incomplete && (
                    <Chip size="small" color="warning" label="Incomplete" sx={{ alignSelf: 'flex-start', mt: 0.5 }} />
                  )}
                </Stack>
              )}
            </Paper>
          );
        })}
      </Box>

      <Typography variant="h6" gutterBottom>
        Day totals
      </Typography>
      <TableContainer className="table-scroll" component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nutrient</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {KEY_CODES.map((code) => {
              const n = nutrientByCode[code];
              const missing = summary?.missingNutrientCodes?.includes(code);
              return (
                <TableRow key={code}>
                  <TableCell>{n?.name || code}</TableCell>
                  <TableCell align="right">
                    {formatNutrientValue(missing ? null : summary?.totals?.[code], {
                      unitShort: n?.unitShort,
                      missing,
                      decimals: code === 'ENERC' ? 0 : 1,
                    })}
                  </TableCell>
                  <TableCell>
                    {missing ? (
                      <Chip size="small" color="warning" label="Incomplete" />
                    ) : (
                      <Chip size="small" color="success" variant="outlined" label="OK" />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" gutterBottom>
        Item-wise nutrient breakdown
      </Typography>
      <TableContainer className="table-scroll" component={Paper} variant="outlined" sx={{ mb: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Meal</TableCell>
              <TableCell>Food</TableCell>
              <TableCell>Group</TableCell>
              <TableCell align="right">g</TableCell>
              <TableCell align="right">Energy</TableCell>
              <TableCell align="right">Protein</TableCell>
              <TableCell align="right">Fat</TableCell>
              <TableCell align="right">CHO</TableCell>
              <TableCell>Flags</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {mealOrder.flatMap((meal) =>
              entries
                .filter((e) => e.meal === meal)
                .map((entry) => {
                  const food = foodById[entry.foodId];
                  const mealEntries = summary?.meals?.[meal]?.entries || [];
                  const calc =
                    mealEntries.find(
                      (c) => c.foodId === entry.foodId && Number(c.grams) === Number(entry.grams)
                    ) || mealEntries.find((c) => c.foodId === entry.foodId);
                  return (
                    <TableRow key={entry.entryId}>
                      <TableCell>{meal}</TableCell>
                      <TableCell>{food?.name || entry.foodId}</TableCell>
                      <TableCell>{groupById[food?.foodGroupId]?.name || '—'}</TableCell>
                      <TableCell align="right">{entry.grams}</TableCell>
                      <TableCell align="right">
                        {formatNutrientValue(calc?.contributions?.ENERC, {
                          missing: calc?.missingNutrientCodes?.includes('ENERC'),
                          decimals: 0,
                        })}
                      </TableCell>
                      <TableCell align="right">
                        {formatNutrientValue(calc?.contributions?.PROTCNT, {
                          missing: calc?.missingNutrientCodes?.includes('PROTCNT'),
                          decimals: 1,
                        })}
                      </TableCell>
                      <TableCell align="right">
                        {formatNutrientValue(calc?.contributions?.FAT, {
                          missing: calc?.missingNutrientCodes?.includes('FAT'),
                          decimals: 1,
                        })}
                      </TableCell>
                      <TableCell align="right">
                        {formatNutrientValue(calc?.contributions?.CHOCDF, {
                          missing: calc?.missingNutrientCodes?.includes('CHOCDF'),
                          decimals: 1,
                        })}
                      </TableCell>
                      <TableCell>
                        {calc?.incomplete ? (
                          <Chip size="small" color="warning" label="Incomplete" />
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Divider sx={{ my: 2 }} />
      <Typography variant="caption" color="text.secondary">
        Calculated at{' '}
        {summary?.calculatedAt
          ? formatDate(summary.calculatedAt, { dateStyle: 'medium', timeStyle: 'short' })
          : '—'}
        {' · '}Reference version: {summary?.referenceVersion || meta.referenceVersion || '—'}
      </Typography>
    </Box>
  );
}
