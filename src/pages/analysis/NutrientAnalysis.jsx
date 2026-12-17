import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  FormControl,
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
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../../context/DataContext';
import { formatDate, formatNutrientValue } from '../../utils/formatters';
import {
  calculateParticipantTotals,
  calculateProjectTotals,
  calculateRecallSummary,
  stampCalculation,
} from '../../services/calculation';
import PageHeader from '../../components/common/PageHeader';
import { exportToCSV } from '../../services/importExport';
import DownloadIcon from '@mui/icons-material/Download';
import AnalysisTabs, { buildAnalysisQuery } from './AnalysisTabs';

const CHART_COLORS = ['#0D3B66', '#1B9AAA', '#3D7EA6', '#5BA3B8', '#8BB8C9', '#F4A261', '#2A9D8F', '#E76F51'];
const DEFAULT_CODES = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'CA', 'FE', 'VITC'];

const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

export default function NutrientAnalysis() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    projects = [],
    participants = [],
    recalls = [],
    foodEntries = [],
    foods = [],
    nutrients = [],
    settings = {},
    meta = {},
  } = useData();

  const mealOrder = settings?.app?.defaultMealOrder || ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

  const [projectId, setProjectId] = useState(
    () => searchParams.get('projectId') || projects[0]?.id || 'individual'
  );
  const [participantId, setParticipantId] = useState(() => searchParams.get('participantId') || 'all');
  const [recallId, setRecallId] = useState(() => searchParams.get('recallId') || 'all');
  const [meal, setMeal] = useState(() => searchParams.get('meal') || 'all');
  const [selectedNutrients, setSelectedNutrients] = useState(() =>
    nutrients.filter((n) => DEFAULT_CODES.includes(n.code))
  );

  const filterParams = buildAnalysisQuery({ projectId, participantId, recallId, meal });

  const filteredParticipants = useMemo(
    () =>
      participants.filter((p) =>
        projectId === 'individual' ? !p.projectId : !projectId || p.projectId === projectId
      ),
    [participants, projectId]
  );

  const filteredRecalls = useMemo(
    () =>
      recalls.filter(
        (r) =>
          (projectId === 'individual' ? !r.projectId : !projectId || r.projectId === projectId) &&
          (participantId === 'all' || r.participantId === participantId)
      ),
    [recalls, projectId, participantId]
  );

  const scopedEntries = useMemo(
    () =>
      meal === 'all' || meal === 'Full day'
        ? foodEntries
        : foodEntries.filter((e) => e.meal === meal),
    [foodEntries, meal]
  );

  const analysis = useMemo(() => {
    const codes = (selectedNutrients.length ? selectedNutrients : nutrients.filter((n) => DEFAULT_CODES.includes(n.code))).map(
      (n) => n.code
    );

    if (recallId !== 'all') {
      const recall = recalls.find((r) => r.recallId === recallId);
      if (!recall) return null;
      const summary = stampCalculation(
        calculateRecallSummary(recall, scopedEntries, foods, nutrients, mealOrder),
        meta.referenceVersion || settings?.app?.referenceVersion
      );
      return { level: 'recall', summary, codes, recalls: [summary] };
    }

    if (participantId !== 'all') {
      const totals = stampCalculation(
        calculateParticipantTotals(
          participantId,
          recalls.filter((r) =>
            projectId === 'individual' ? !r.projectId : !projectId || r.projectId === projectId
          ),
          scopedEntries,
          foods,
          nutrients,
          mealOrder
        ),
        meta.referenceVersion || settings?.app?.referenceVersion
      );
      return { level: 'participant', summary: totals, codes, recalls: totals.recalls || [] };
    }

    const projectTotals = stampCalculation(
      calculateProjectTotals(
        projectId === 'individual' ? null : projectId,
        participants,
        recalls,
        scopedEntries,
        foods,
        nutrients,
        mealOrder
      ),
      meta.referenceVersion || settings?.app?.referenceVersion
    );
    const summaries = (projectTotals.participants || []).flatMap((p) => p.recalls || []);
    return {
      level: 'project',
      summary: projectTotals,
      codes,
      recalls: summaries,
    };
  }, [
    projectId,
    participantId,
    recallId,
    selectedNutrients,
    participants,
    recalls,
    scopedEntries,
    foods,
    nutrients,
    mealOrder,
    meta,
    settings,
    meal,
  ]);

  const nutrientByCode = useMemo(
    () => Object.fromEntries(nutrients.map((n) => [n.code, n])),
    [nutrients]
  );

  const barData = useMemo(() => {
    if (!analysis?.summary) return [];
    return analysis.codes.map((code) => {
      const n = nutrientByCode[code];
      const missing = analysis.summary.missingNutrientCodes?.includes(code);
      let raw;
      if (analysis.level === 'participant') {
        raw = analysis.summary.averages?.[code];
      } else if (analysis.level === 'project') {
        raw = analysis.summary.meanOfParticipantAverages?.[code];
      } else {
        raw = analysis.summary.totals?.[code];
      }
      return {
        code,
        name: n?.shortName || code,
        value: missing || raw === null || raw === undefined ? null : Number(raw),
        missing,
      };
    });
  }, [analysis, nutrientByCode]);

  const mealPieData = useMemo(() => {
    if (analysis?.level !== 'recall' || !analysis.summary?.meals) return [];
    return mealOrder.map((meal) => ({
      name: meal,
      value: Number(analysis.summary.meals[meal]?.totals?.ENERC) || 0,
    })).filter((d) => d.value > 0);
  }, [analysis, mealOrder]);

  const itemRows = useMemo(() => {
    if (analysis?.level !== 'recall') return [];
    const recall = recalls.find((r) => r.recallId === recallId);
    if (!recall) return [];
    const entries = foodEntries.filter((e) => e.recallId === recallId);
    const foodById = Object.fromEntries(foods.map((f) => [f.foodId, f]));
    return entries.map((e) => {
      const mealCalc = analysis.summary.meals?.[e.meal];
      const calc = (mealCalc?.entries || []).find(
        (c) => c.foodId === e.foodId && Number(c.grams) === Number(e.grams)
      );
      return { entry: e, food: foodById[e.foodId], calc };
    });
  }, [analysis, recallId, recalls, foodEntries, foods]);

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title="Nutrient analysis"
        subtitle="Apply four-layer filters, review calculated nutrients, then export. Custom research Excel and adequacy live under Custom reports / Exports."
        backFallback="/dashboard"
      />

      <AnalysisTabs filterParams={filterParams} />

      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, mb: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 0.5, color: 'primary.dark' }}>
          Four-layer filters
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
          1 Project → 2 Participant → 3 Recall → 4 Meal. Set these first, then export the analysed
          result for the same scope.
        </Typography>
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          flexWrap="wrap"
          useFlexGap
        >
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 200 }, width: { xs: '100%', md: 'auto' } }}
          >
            <InputLabel id="na-prj">1 · Project</InputLabel>
            <Select
              labelId="na-prj"
              label="1 · Project"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setParticipantId('all');
                setRecallId('all');
              }}
            >
              <MenuItem value="individual">None</MenuItem>
              {projects.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', md: 'auto' } }}
          >
            <InputLabel id="na-part">2 · Participant</InputLabel>
            <Select
              labelId="na-part"
              label="2 · Participant"
              value={participantId}
              onChange={(e) => {
                setParticipantId(e.target.value);
                setRecallId('all');
              }}
            >
              <MenuItem value="all">All (project)</MenuItem>
              {filteredParticipants.map((p) => (
                <MenuItem key={p.participantId} value={p.participantId}>
                  {p.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', md: 'auto' } }}
          >
            <InputLabel id="na-rec">3 · Recall</InputLabel>
            <Select
              labelId="na-rec"
              label="3 · Recall"
              value={recallId}
              onChange={(e) => setRecallId(e.target.value)}
            >
              <MenuItem value="all">All recalls</MenuItem>
              {filteredRecalls.map((r) => (
                <MenuItem key={r.recallId} value={r.recallId}>
                  {r.recallId} · {formatDate(r.date)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', md: 'auto' } }}
          >
            <InputLabel id="na-meal">4 · Meal</InputLabel>
            <Select
              labelId="na-meal"
              label="4 · Meal"
              value={meal}
              onChange={(e) => setMeal(e.target.value)}
            >
              <MenuItem value="all">All meals</MenuItem>
              <MenuItem value="Full day">Full day</MenuItem>
              {MEALS.map((m) => (
                <MenuItem key={m} value={m}>
                  {m}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Autocomplete
            multiple
            size="small"
            sx={{ minWidth: { xs: 0, sm: 280 }, width: { xs: '100%', md: 'auto' }, flex: 1 }}
            options={nutrients}
            value={selectedNutrients}
            onChange={(_, v) => setSelectedNutrients(v)}
            getOptionLabel={(o) => `${o.shortName} (${o.code})`}
            renderInput={(params) => <TextField {...params} label="Nutrients to show" />}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => (
                <Chip
                  {...getTagProps({ index })}
                  key={option.code}
                  size="small"
                  label={option.shortName}
                />
              ))
            }
          />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }}>
          <Button
            variant="contained"
            color="secondary"
            startIcon={<DownloadIcon />}
            onClick={() => {
              const rows = (analysis?.codes || []).map((code) => {
                const n = nutrientByCode[code];
                const primary =
                  analysis.level === 'participant'
                    ? analysis.summary?.averages?.[code]
                    : analysis.level === 'project'
                      ? analysis.summary?.meanOfParticipantAverages?.[code]
                      : analysis.summary?.totals?.[code];
                return {
                  nutrient: n?.shortName || code,
                  code,
                  value: primary ?? '',
                  projectId,
                  participantId,
                  recallId,
                  meal,
                  level: analysis?.level || '',
                };
              });
              exportToCSV(rows, `analysis_${projectId}_${participantId}_${recallId}.csv`);
            }}
          >
            Export filtered analysis (CSV)
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              const params = new URLSearchParams(filterParams);
              params.set('class', 'analysed_results');
              params.set('dataset', 'nutrientSummaries');
              params.set('from', 'analysis');
              navigate(`/exports?${params.toString()}`);
            }}
          >
            Continue to Exports
          </Button>
          <Button
            variant="outlined"
            onClick={() => {
              const params = new URLSearchParams(filterParams);
              navigate(`/reports?${params.toString()}`);
            }}
          >
            Open custom reports
          </Button>
        </Stack>
      </Paper>

      {analysis?.summary?.incomplete && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Incomplete data detected. Missing nutrient codes:{' '}
          {(analysis.summary.missingNutrientCodes || []).join(', ') || '—'}. Missing values are never
          treated as zero.
          {analysis.summary.affectedFoodsByNutrient &&
            ` Affected foods: ${Object.values(analysis.summary.affectedFoodsByNutrient)
              .flat()
              .filter((v, i, a) => a.indexOf(v) === i)
              .slice(0, 8)
              .join(', ')}.`}
        </Alert>
      )}

      <Alert severity="info" sx={{ mb: 2 }}>
        Calculation timestamp:{' '}
        {analysis?.summary?.calculatedAt
          ? formatDate(analysis.summary.calculatedAt, { dateStyle: 'medium', timeStyle: 'short' })
          : '—'}
        {' · '}Reference version:{' '}
        {analysis?.summary?.referenceVersion || meta.referenceVersion || '—'}
        {' · '}Level: {analysis?.level || '—'}
        {analysis?.level === 'participant' &&
          ` · Valid recall days: ${analysis.summary.validRecallDayCount ?? 0}`}
        {analysis?.level === 'project' &&
          ` · Participants included: ${analysis.summary.participantsIncluded ?? 0}/${analysis.summary.participantCount ?? 0} · Valid recall days: ${analysis.summary.validRecallDayCount ?? 0}`}
        {analysis?.summary?.statisticLabels && (
          <>
            {' · '}
            {analysis.level === 'participant'
              ? analysis.summary.statisticLabels.averages
              : analysis.level === 'project'
                ? analysis.summary.statisticLabels.meanOfParticipantAverages
                : analysis.summary.statisticLabels.totals || 'Sum of food-entry contributions'}
          </>
        )}
      </Alert>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1.2fr 1fr' },
          gap: 2,
          mb: 3,
        }}
      >
        <Paper variant="outlined" sx={{ p: 2, height: 360 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            {analysis?.level === 'participant'
              ? 'Average daily intake (valid recall days)'
              : analysis?.level === 'project'
                ? 'Mean of participant average daily intakes'
                : 'Recall-day nutrient totals (sum)'}
          </Typography>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" name="Amount">
                {barData.map((entry, index) => (
                  <Cell
                    key={entry.code}
                    fill={entry.missing ? '#E0E0E0' : CHART_COLORS[index % CHART_COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, height: 360 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Energy by meal {analysis?.level === 'recall' ? '' : '(select a recall)'}
          </Typography>
          {mealPieData.length === 0 ? (
            <Typography color="text.secondary" sx={{ mt: 6 }} align="center">
              Select a single recall to view meal-wise energy share.
            </Typography>
          ) : (
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie data={mealPieData} dataKey="value" nameKey="name" outerRadius={100} label>
                  {mealPieData.map((entry, index) => (
                    <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Paper>
      </Box>

      <Typography variant="h6" gutterBottom>
        Aggregate table
      </Typography>
      <TableContainer className="table-scroll" component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nutrient</TableCell>
              <TableCell align="right">
                {analysis?.level === 'participant'
                  ? 'Average / day'
                  : analysis?.level === 'project'
                    ? 'Mean of participant averages'
                    : 'Total (sum)'}
              </TableCell>
              {analysis?.level === 'participant' && (
                <TableCell align="right">Median / day</TableCell>
              )}
              {analysis?.level === 'project' && (
                <TableCell align="right">Sum of participant totals</TableCell>
              )}
              <TableCell align="right">Contributing records</TableCell>
              <TableCell>Unit</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(analysis?.codes || []).map((code) => {
              const n = nutrientByCode[code];
              const missing = analysis.summary?.missingNutrientCodes?.includes(code);
              const primary =
                analysis.level === 'participant'
                  ? analysis.summary?.averages?.[code]
                  : analysis.level === 'project'
                    ? analysis.summary?.meanOfParticipantAverages?.[code]
                    : analysis.summary?.totals?.[code];
              const secondary =
                analysis.level === 'participant'
                  ? analysis.summary?.medians?.[code]
                  : analysis.level === 'project'
                    ? analysis.summary?.totals?.[code]
                    : null;
              const contrib =
                analysis.summary?.contributingRecordCountByCode?.[code] ??
                analysis.summary?.recordCount ??
                '—';
              return (
                <TableRow key={code}>
                  <TableCell>{n?.name || code}</TableCell>
                  <TableCell align="right">
                    {formatNutrientValue(missing ? null : primary, {
                      missing,
                      decimals: code === 'ENERC' ? 0 : 1,
                    })}
                  </TableCell>
                  {analysis?.level === 'participant' && (
                    <TableCell align="right">
                      {formatNutrientValue(missing ? null : secondary, {
                        missing,
                        decimals: code === 'ENERC' ? 0 : 1,
                      })}
                    </TableCell>
                  )}
                  {analysis?.level === 'project' && (
                    <TableCell align="right">
                      {formatNutrientValue(missing ? null : secondary, {
                        missing,
                        decimals: code === 'ENERC' ? 0 : 1,
                      })}
                    </TableCell>
                  )}
                  <TableCell align="right">{contrib}</TableCell>
                  <TableCell>{n?.unitShort}</TableCell>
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

      {analysis?.level === 'recall' && (
        <>
          <Typography variant="h6" gutterBottom>
            Item-wise contributions
          </Typography>
          <TableContainer className="table-scroll" component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Meal</TableCell>
                  <TableCell>Food</TableCell>
                  <TableCell align="right">g</TableCell>
                  {(analysis.codes || []).slice(0, 5).map((code) => (
                    <TableCell key={code} align="right">
                      {nutrientByCode[code]?.shortName || code}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {itemRows.map(({ entry, food, calc }) => (
                  <TableRow key={entry.entryId}>
                    <TableCell>{entry.meal}</TableCell>
                    <TableCell>{food?.name || entry.foodId}</TableCell>
                    <TableCell align="right">{entry.grams}</TableCell>
                    {(analysis.codes || []).slice(0, 5).map((code) => {
                      const missing = calc?.missingNutrientCodes?.includes(code);
                      return (
                        <TableCell key={code} align="right">
                          {formatNutrientValue(missing ? null : calc?.contributions?.[code], {
                            missing,
                            decimals: code === 'ENERC' ? 0 : 1,
                          })}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      {analysis?.level !== 'recall' && (analysis?.recalls || []).length > 0 && (
        <>
          <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
            Recall-wise energy
          </Typography>
          <TableContainer className="table-scroll" component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Recall</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Items</TableCell>
                  <TableCell align="right">Energy (kcal)</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(analysis.recalls || []).map((r) => (
                  <TableRow key={r.recallId}>
                    <TableCell>{r.recallId}</TableCell>
                    <TableCell>{formatDate(r.date)}</TableCell>
                    <TableCell align="right">{r.entryCount}</TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(
                        r.missingNutrientCodes?.includes('ENERC') ? null : r.totals?.ENERC,
                        {
                          missing: r.missingNutrientCodes?.includes('ENERC'),
                          decimals: 0,
                        }
                      )}
                    </TableCell>
                    <TableCell>
                      {r.incomplete ? (
                        <Chip size="small" color="warning" label="Incomplete" />
                      ) : (
                        <Chip size="small" color="success" variant="outlined" label="OK" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
    </Box>
  );
}
