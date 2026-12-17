import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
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
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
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
import { formatDate, formatNumber } from '../../utils/formatters';
import { calculateFoodGroupGrams, stampCalculation } from '../../services/calculation';
import { exportToCSV } from '../../services/importExport';
import PageHeader from '../../components/common/PageHeader';
import AnalysisTabs, { buildAnalysisQuery } from './AnalysisTabs';

const CHART_COLORS = ['#0D3B66', '#1B9AAA', '#3D7EA6', '#5BA3B8', '#8BB8C9', '#F4A261', '#2A9D8F', '#E76F51', '#264653', '#E9C46A', '#A8DADC', '#457B9D'];
const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

export default function FoodGroupAnalysis() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    projects = [],
    participants = [],
    recalls = [],
    foodEntries = [],
    foods = [],
    foodGroups = [],
    meta = {},
    settings = {},
  } = useData();

  const [projectId, setProjectId] = useState(
    () => searchParams.get('projectId') || projects[0]?.id || ''
  );
  const [participantId, setParticipantId] = useState(() => searchParams.get('participantId') || 'all');
  const [recallId, setRecallId] = useState(() => searchParams.get('recallId') || 'all');
  const [meal, setMeal] = useState(() => searchParams.get('meal') || 'all');

  const filterParams = buildAnalysisQuery({ projectId, participantId, recallId, meal });

  const filteredParticipants = useMemo(
    () => participants.filter((p) => !projectId || p.projectId === projectId),
    [participants, projectId]
  );

  const filteredRecalls = useMemo(
    () =>
      recalls.filter(
        (r) =>
          (!projectId || r.projectId === projectId) &&
          (participantId === 'all' || r.participantId === participantId)
      ),
    [recalls, projectId, participantId]
  );

  const scopedEntries = useMemo(() => {
    const recallIds = new Set(
      (recallId !== 'all'
        ? recalls.filter((r) => r.recallId === recallId)
        : filteredRecalls
      ).map((r) => r.recallId)
    );
    return foodEntries.filter(
      (e) =>
        recallIds.has(e.recallId) &&
        (meal === 'all' || meal === 'Full day' || e.meal === meal)
    );
  }, [foodEntries, recalls, filteredRecalls, recallId, meal]);

  const analysis = useMemo(() => {
    const gramsMap = calculateFoodGroupGrams(scopedEntries, foods, foodGroups);
    const rows = Object.values(gramsMap)
      .map((g) => ({ ...g }))
      .sort((a, b) => b.grams - a.grams);
    return stampCalculation(
      { rows, totalGrams: rows.reduce((s, r) => s + r.grams, 0) },
      meta.referenceVersion || settings?.app?.referenceVersion
    );
  }, [scopedEntries, foods, foodGroups, meta, settings]);

  const chartData = useMemo(
    () => analysis.rows.filter((r) => r.grams > 0).map((r) => ({ name: r.name, grams: r.grams })),
    [analysis]
  );

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title="Food-group analysis"
        subtitle="Same four-layer scope as nutrient analysis. Review edible grams by food group, then export."
        backFallback="/analysis/nutrients"
      />

      <AnalysisTabs filterParams={filterParams} />

      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, mb: 2 }}>
        <Typography variant="subtitle2" sx={{ mb: 0.5, color: 'primary.dark' }}>
          Four-layer filters
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
          1 Project → 2 Participant → 3 Recall → 4 Meal. Filters carry through to Exports.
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
            <InputLabel id="fg-prj">1 · Project</InputLabel>
            <Select
              labelId="fg-prj"
              label="1 · Project"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setParticipantId('all');
                setRecallId('all');
              }}
            >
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
            <InputLabel id="fg-part">2 · Participant</InputLabel>
            <Select
              labelId="fg-part"
              label="2 · Participant"
              value={participantId}
              onChange={(e) => {
                setParticipantId(e.target.value);
                setRecallId('all');
              }}
            >
              <MenuItem value="all">All</MenuItem>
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
            <InputLabel id="fg-rec">3 · Recall</InputLabel>
            <Select
              labelId="fg-rec"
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
            <InputLabel id="fg-meal">4 · Meal</InputLabel>
            <Select
              labelId="fg-meal"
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
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }}>
          <Button
            variant="contained"
            color="secondary"
            startIcon={<DownloadIcon />}
            onClick={() => {
              const stamp = new Date().toISOString().replace(/[:.]/g, '-');
              const rows = (analysis.rows || []).map((r) => ({
                projectId,
                participantId,
                recallId,
                meal,
                foodGroupId: r.foodGroupId,
                foodGroupCode: r.code,
                foodGroupName: r.name,
                grams: r.grams,
                entryCount: r.entryCount,
              }));
              exportToCSV(rows, `food_groups_${projectId}_${stamp}.csv`);
            }}
          >
            Export filtered analysis (CSV)
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              const params = new URLSearchParams(filterParams);
              params.set('class', 'analysed_results');
              params.set('dataset', 'foodGroupSummaries');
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

      <Alert severity="info" sx={{ mb: 2 }}>
        Total edible grams: {formatNumber(analysis.totalGrams, 0)} g · Calculated{' '}
        {formatDate(analysis.calculatedAt, { dateStyle: 'medium', timeStyle: 'short' })} · Ref{' '}
        {analysis.referenceVersion || '—'}
      </Alert>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1.2fr 1fr' },
          gap: 2,
          mb: 3,
        }}
      >
        <Paper variant="outlined" sx={{ p: 2, height: 380 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Grams by food group
          </Typography>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="grams" name="Grams">
                {chartData.map((entry, index) => (
                  <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, height: 380 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Share of intake
          </Typography>
          {chartData.length === 0 ? (
            <Typography color="text.secondary" align="center" sx={{ mt: 8 }}>
              No food entries in the current filter.
            </Typography>
          ) : (
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie data={chartData} dataKey="grams" nameKey="name" outerRadius={105} label={false}>
                  {chartData.map((entry, index) => (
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

      <TableContainer className="table-scroll" component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Food group</TableCell>
              <TableCell>Code</TableCell>
              <TableCell align="right">Grams consumed</TableCell>
              <TableCell align="right">% of total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {analysis.rows.map((row) => (
              <TableRow key={row.foodGroupId}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.code}</TableCell>
                <TableCell align="right">{formatNumber(row.grams, 1)}</TableCell>
                <TableCell align="right">
                  {analysis.totalGrams > 0
                    ? formatNumber((row.grams / analysis.totalGrams) * 100, 1)
                    : '0.0'}
                  %
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
