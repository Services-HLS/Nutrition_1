import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControl,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSearchParams } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { exportToXLSX, exportToXLSXMultiSheet } from '../../services/importExport.js';
import { formatNutrientValue, formatNumber } from '../../utils/formatters.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import AnalysisTabs, { buildAnalysisQuery } from '../analysis/AnalysisTabs.jsx';
import CustomReportDialog from './CustomReportDialog.jsx';
import {
  DEFAULT_FOOD_GROUP_IDS,
  DEFAULT_NUTRIENT_CODES,
  MEAL_OPTIONS,
  aggregateByFoodGroup,
  aggregateByFoodItem,
  aggregateByNutrient,
  buildExportSheets,
  buildReportLines,
  summarizeLines,
} from './reportEngine.js';

const PAGE_SIZE_OPTIONS = [10, 25, 50];

function SummaryCard({ icon, label, value, hint }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        height: '100%',
        borderRadius: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FBF9FC 100%)',
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 1.5,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'rgba(31, 122, 77, 0.12)',
          color: 'secondary.dark',
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box minWidth={0} sx={{ flex: 1 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          fontWeight={650}
          sx={{ display: 'block', lineHeight: 1.3 }}
        >
          {label}
        </Typography>
        <Typography
          variant="h5"
          fontWeight={800}
          color="primary.dark"
          sx={{ lineHeight: 1.25, my: 0.25 }}
        >
          {value}
        </Typography>
        {hint ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
            {hint}
          </Typography>
        ) : null}
      </Box>
    </Paper>
  );
}

function FilterFieldLabel({ children, actions }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      spacing={1}
      sx={{ mb: 0.75, minHeight: 28 }}
    >
      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: 0.2 }}>
        {children}
      </Typography>
      {actions ? (
        <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" useFlexGap>
          {actions}
        </Stack>
      ) : null}
    </Stack>
  );
}

function QuickLink({ children, onClick }) {
  return (
    <Button
      size="small"
      variant="text"
      onClick={onClick}
      sx={{
        minWidth: 0,
        px: 0.75,
        py: 0,
        fontSize: '0.72rem',
        fontWeight: 650,
        lineHeight: 1.4,
        textTransform: 'none',
      }}
    >
      {children}
    </Button>
  );
}

function sortRows(rows, orderBy, order) {
  if (!orderBy) return rows;
  const sorted = [...rows].sort((a, b) => {
    const av = a[orderBy];
    const bv = b[orderBy];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === 'number' && typeof bv === 'number') return av - bv;
    return String(av).localeCompare(String(bv), undefined, { sensitivity: 'base' });
  });
  return order === 'desc' ? sorted.reverse() : sorted;
}

export default function Reports() {
  useData();
  const { enqueueSnackbar } = useSnackbar();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [recalls, setRecalls] = useState([]);
  const [entries, setEntries] = useState([]);
  const [foods, setFoods] = useState([]);
  const [foodGroups, setFoodGroups] = useState([]);
  const [nutrients, setNutrients] = useState([]);

  const [projectId, setProjectId] = useState(() => searchParams.get('projectId') || '');
  const [participantIds, setParticipantIds] = useState(() => {
    const pid = searchParams.get('participantId');
    return pid ? [pid] : [];
  });
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [meals, setMeals] = useState(() => {
    const meal = searchParams.get('meal');
    if (meal && meal !== 'all' && meal !== 'Full day' && MEAL_OPTIONS.includes(meal)) {
      return [meal];
    }
    return [...MEAL_OPTIONS];
  });
  const [foodGroupIds, setFoodGroupIds] = useState([...DEFAULT_FOOD_GROUP_IDS]);
  const [foodIds, setFoodIds] = useState([]);
  const [nutrientCodes, setNutrientCodes] = useState([...DEFAULT_NUTRIENT_CODES]);

  const filterParams = useMemo(
    () =>
      buildAnalysisQuery({
        projectId,
        participantId: participantIds.length === 1 ? participantIds[0] : 'all',
        recallId: searchParams.get('recallId') || 'all',
        meal: meals.length === 1 ? meals[0] : 'all',
      }),
    [projectId, participantIds, meals, searchParams]
  );

  const [view, setView] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState('');
  const [order, setOrder] = useState('asc');
  const [builderOpen, setBuilderOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [proj, part, rec, ent, food, groups, nuts] = await Promise.all([
      api.getProjects(),
      api.getParticipants(),
      api.getRecalls(),
      api.getFoodEntries(),
      api.getFoods(),
      api.getFoodGroups(),
      api.getNutrients(),
    ]);
    const projectList = proj.data || [];
    setProjects(projectList);
    setParticipants(part.data || []);
    setRecalls(rec.data || []);
    setEntries(ent.data || []);
    setFoods(food.data || []);
    setFoodGroups(groups.data || []);
    setNutrients(nuts.data || []);
    if (!projectId && projectList.length) {
      const first = projectList.find((p) => p.status === 'active') || projectList[0];
      setProjectId(first.id);
    }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const projectParticipants = useMemo(
    () => participants.filter((p) => !projectId || p.projectId === projectId),
    [participants, projectId]
  );

  const availableFoods = useMemo(() => {
    const groupSet = foodGroupIds.length ? new Set(foodGroupIds) : null;
    return foods.filter((f) => !groupSet || groupSet.has(f.foodGroupId));
  }, [foods, foodGroupIds]);

  const filters = useMemo(
    () => ({
      projectId,
      participantIds,
      dateFrom,
      dateTo,
      meals,
      foodGroupIds,
      foodIds,
      nutrientCodes,
    }),
    [projectId, participantIds, dateFrom, dateTo, meals, foodGroupIds, foodIds, nutrientCodes]
  );

  const { lines, nutrientList } = useMemo(
    () =>
      buildReportLines({
        projects,
        participants,
        recalls,
        entries,
        foods,
        foodGroups,
        nutrients,
        filters,
      }),
    [projects, participants, recalls, entries, foods, foodGroups, nutrients, filters]
  );

  const summary = useMemo(() => summarizeLines(lines, nutrientList), [lines, nutrientList]);
  const nutrientRows = useMemo(() => aggregateByNutrient(lines, nutrientList), [lines, nutrientList]);
  const groupRows = useMemo(() => aggregateByFoodGroup(lines, nutrientList), [lines, nutrientList]);
  const foodRows = useMemo(() => aggregateByFoodItem(lines, nutrientList), [lines, nutrientList]);

  const participantDetail = useMemo(() => {
    if (participantIds.length !== 1) return null;
    const pid = participantIds[0];
    const person = participants.find((p) => p.participantId === pid);
    const personLines = lines.filter((l) => l.participantId === pid);
    return {
      person,
      lines: personLines,
      byMeal: MEAL_OPTIONS.map((meal) => ({
        meal,
        count: personLines.filter((l) => l.meal === meal).length,
        grams: personLines
          .filter((l) => l.meal === meal)
          .reduce((s, l) => s + (Number(l.edibleGrams) || 0), 0),
      })),
      nutrients: aggregateByNutrient(personLines, nutrientList),
    };
  }, [participantIds, participants, lines, nutrientList]);

  const activeRows = view === 0 ? nutrientRows : view === 1 ? groupRows : view === 2 ? foodRows : lines;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeRows;
    return activeRows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [activeRows, search]);

  const sortedRows = useMemo(
    () => sortRows(filteredRows, orderBy, order),
    [filteredRows, orderBy, order]
  );

  const pagedRows = useMemo(
    () => sortedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [sortedRows, page, rowsPerPage]
  );

  useEffect(() => {
    setPage(0);
  }, [view, search, filters]);

  const chartData = useMemo(() => {
    if (view === 0) {
      return nutrientRows
        .filter((r) => r.total != null)
        .slice(0, 10)
        .map((r) => ({ name: r.name, value: r.total }));
    }
    if (view === 1) {
      return groupRows.slice(0, 8).map((r) => ({ name: r.foodGroupName, value: r.totalGrams || 0 }));
    }
    return foodRows.slice(0, 8).map((r) => ({ name: r.foodName, value: r.totalGrams || 0 }));
  }, [view, nutrientRows, groupRows, foodRows]);

  const toggleSort = (key) => {
    if (orderBy === key) setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    else {
      setOrderBy(key);
      setOrder('asc');
    }
  };

  const toggleList = (list, value, setter) => {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const exportCurrentView = () => {
    if (!lines.length) {
      enqueueSnackbar('No records to export for current filters', { variant: 'warning' });
      return;
    }
    const mode = view === 0 ? 'nutrient' : view === 1 ? 'food_group' : view === 2 ? 'food_item' : 'line';
    const project = projects.find((p) => p.id === projectId);
    const sheets = buildExportSheets({
      mode,
      lines,
      nutrientList,
      meta: {
        exportedAt: new Date().toISOString(),
        projectId,
        projectName: project?.name,
        participantLabels: projectParticipants
          .filter((p) => !participantIds.length || participantIds.includes(p.participantId))
          .map((p) => `${p.name} (${p.participantId})`),
        meals,
        foodGroupLabels: foodGroups.filter((g) => foodGroupIds.includes(g.id)).map((g) => g.name),
      },
    });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    exportToXLSXMultiSheet(sheets, `reports_${mode}_${stamp}.xlsx`);
    enqueueSnackbar(`Exported ${lines.length} record(s) to Excel`, { variant: 'success' });
  };

  if (loading) {
    return <Alert severity="info">Loading nutritional report workspace…</Alert>;
  }

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title="Custom reports"
        subtitle="Research Excel workspace: Participant → Meal → Food group → Food item → Nutrients. For calculated nutrient / food-group review, use Analysis first, then Exports."
        backFallback="/analysis/nutrients"
        actions={
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportCurrentView}>
              Export current view
            </Button>
            <Button variant="contained" startIcon={<TuneIcon />} onClick={() => setBuilderOpen(true)}>
              Custom report builder
            </Button>
          </Stack>
        }
      />

      <AnalysisTabs filterParams={filterParams} />

      <Alert severity="info" sx={{ mb: 2.5 }}>
        Build a custom multi-sheet Excel workbook for research. Cascading filters follow Participant →
        Meal → Food group → Food item → Nutrients. Adequacy vs recommendations is available from Class B
        Exports when recommendation profiles exist.
      </Alert>

      {/* Filters */}
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mb: 2.5 }}>
        <Typography variant="subtitle1" fontWeight={700} color="primary.dark" sx={{ mb: 2 }}>
          Report filters
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: {
              xs: '1fr',
              sm: '1fr 1fr',
              lg: '1.4fr 1.2fr 0.9fr 0.9fr',
            },
            alignItems: 'start',
            mb: 2.5,
          }}
        >
          <Box>
            <FilterFieldLabel>Project</FilterFieldLabel>
            <FormControl size="small" fullWidth>
              <Select
                displayEmpty
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setParticipantIds([]);
                }}
                input={<OutlinedInput />}
              >
                {!projectId && (
                  <MenuItem value="">
                    <em>Select project</em>
                  </MenuItem>
                )}
                {projects.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box>
            <FilterFieldLabel>Participants</FilterFieldLabel>
            <FormControl size="small" fullWidth>
              <Select
                multiple
                displayEmpty
                value={participantIds}
                onChange={(e) => setParticipantIds(e.target.value)}
                input={<OutlinedInput />}
                renderValue={(selected) =>
                  selected.length ? `${selected.length} selected` : 'All in project'
                }
              >
                {projectParticipants.map((p) => (
                  <MenuItem key={p.participantId} value={p.participantId}>
                    <Checkbox size="small" checked={participantIds.includes(p.participantId)} />
                    {p.name} ({p.participantId})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box>
            <FilterFieldLabel>From date</FilterFieldLabel>
            <TextField
              size="small"
              type="date"
              fullWidth
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </Box>

          <Box>
            <FilterFieldLabel>To date</FilterFieldLabel>
            <TextField
              size="small"
              type="date"
              fullWidth
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </Box>
        </Box>

        <Box
          sx={{
            mb: 2.5,
            pb: 2.5,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <FilterFieldLabel
            actions={
              <>
                <QuickLink onClick={() => setMeals([...MEAL_OPTIONS])}>All</QuickLink>
                <QuickLink onClick={() => setMeals([])}>Clear</QuickLink>
              </>
            }
          >
            Meal type
          </FilterFieldLabel>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {MEAL_OPTIONS.map((m) => (
              <FormControlLabel
                key={m}
                sx={{ mr: 1.5, ml: 0 }}
                control={
                  <Checkbox
                    size="small"
                    checked={meals.includes(m)}
                    onChange={() => toggleList(meals, m, setMeals)}
                  />
                }
                label={<Typography variant="body2">{m === 'Snack' ? 'Snacks' : m}</Typography>}
              />
            ))}
          </Stack>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' },
            alignItems: 'start',
            mb: 2,
          }}
        >
          <Box>
            <FilterFieldLabel
              actions={
                <>
                  <QuickLink onClick={() => setFoodGroupIds(foodGroups.map((g) => g.id))}>
                    All
                  </QuickLink>
                  <QuickLink onClick={() => setFoodGroupIds([...DEFAULT_FOOD_GROUP_IDS])}>
                    Common 8
                  </QuickLink>
                  <QuickLink
                    onClick={() => {
                      setFoodGroupIds([]);
                      setFoodIds([]);
                    }}
                  >
                    Clear
                  </QuickLink>
                </>
              }
            >
              Food groups
            </FilterFieldLabel>
            <FormControl size="small" fullWidth>
              <Select
                multiple
                displayEmpty
                value={foodGroupIds}
                onChange={(e) => {
                  setFoodGroupIds(e.target.value);
                  setFoodIds([]);
                }}
                input={<OutlinedInput />}
                renderValue={(selected) =>
                  selected.length ? `${selected.length} group(s)` : 'None selected'
                }
              >
                {foodGroups.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    <Checkbox size="small" checked={foodGroupIds.includes(g.id)} />
                    {g.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box>
            <FilterFieldLabel>Food items</FilterFieldLabel>
            <FormControl size="small" fullWidth>
              <Select
                multiple
                displayEmpty
                value={foodIds}
                onChange={(e) => setFoodIds(e.target.value)}
                input={<OutlinedInput />}
                renderValue={(selected) =>
                  selected.length ? `${selected.length} food(s)` : 'All in groups'
                }
              >
                {availableFoods.map((f) => (
                  <MenuItem key={f.foodId} value={f.foodId}>
                    <Checkbox size="small" checked={foodIds.includes(f.foodId)} />
                    {f.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Box>
            <FilterFieldLabel
              actions={
                <>
                  <QuickLink onClick={() => setNutrientCodes(nutrients.map((n) => n.code))}>
                    All ({nutrients.length})
                  </QuickLink>
                  <QuickLink onClick={() => setNutrientCodes([...DEFAULT_NUTRIENT_CODES])}>
                    Core set
                  </QuickLink>
                </>
              }
            >
              Nutrients
            </FilterFieldLabel>
            <FormControl size="small" fullWidth>
              <Select
                multiple
                displayEmpty
                value={nutrientCodes}
                onChange={(e) => setNutrientCodes(e.target.value)}
                input={<OutlinedInput />}
                renderValue={(selected) =>
                  selected.length ? `${selected.length} nutrient(s)` : 'None selected'
                }
              >
                {nutrients.map((n) => (
                  <MenuItem key={n.code} value={n.code}>
                    <Checkbox size="small" checked={nutrientCodes.includes(n.code)} />
                    {n.shortName || n.name} ({n.code})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </Box>

        <Stack
          direction="row"
          spacing={1}
          flexWrap="wrap"
          useFlexGap
          sx={{
            pt: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Chip size="small" color="primary" label={`${summary.lineCount} intake lines`} />
          <Chip size="small" label={`${summary.participantCount} participant(s)`} />
          <Chip size="small" label={`${summary.groupCount} food group(s)`} />
          <Chip size="small" label={`${summary.foodCount} food item(s)`} />
          <Chip size="small" label={`${nutrientList.length} nutrient(s)`} variant="outlined" />
        </Stack>
      </Paper>

      {/* Summary cards */}
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          mb: 2,
          gridTemplateColumns: {
            xs: '1fr 1fr',
            md: 'repeat(4, minmax(0, 1fr))',
          },
        }}
      >
        <SummaryCard
          icon={<PersonOutlineOutlinedIcon fontSize="small" />}
          label="Subjects in scope"
          value={summary.participantCount}
          hint={participantIds.length ? 'Filtered selection' : 'All in project'}
        />
        <SummaryCard
          icon={<RestaurantOutlinedIcon fontSize="small" />}
          label="Food entries"
          value={summary.lineCount}
          hint={`${summary.mealCount} meal type(s)`}
        />
        <SummaryCard
          icon={<ScienceOutlinedIcon fontSize="small" />}
          label="Energy (kcal)"
          value={summary.energy == null ? '—' : formatNumber(summary.energy, 0)}
          hint="Sum of filtered lines"
        />
        <SummaryCard
          icon={<CategoryOutlinedIcon fontSize="small" />}
          label="Protein (g)"
          value={summary.protein == null ? '—' : formatNumber(summary.protein, 1)}
          hint="Sum of filtered lines"
        />
      </Box>

      {/* Chart + views */}
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mb: 2.5 }}>
        <Tabs
          value={view}
          onChange={(_, v) => {
            setView(v);
            setOrderBy('');
            setSearch('');
            setPage(0);
          }}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{
            mb: 2.5,
            minHeight: 48,
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTab-root': {
              minHeight: 48,
              textTransform: 'none',
              fontWeight: 650,
              alignItems: 'center',
            },
          }}
        >
          <Tab label="Nutrient-wise" icon={<ScienceOutlinedIcon fontSize="small" />} iconPosition="start" />
          <Tab label="Food group-wise" icon={<CategoryOutlinedIcon fontSize="small" />} iconPosition="start" />
          <Tab label="Food item-wise" icon={<RestaurantOutlinedIcon fontSize="small" />} iconPosition="start" />
          <Tab label="Participant detail" icon={<PersonOutlineOutlinedIcon fontSize="small" />} iconPosition="start" />
        </Tabs>

        {view < 3 && chartData.length > 0 && (
          <Box sx={{ height: { xs: 220, sm: 260 }, mb: 2, width: '100%', minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 48 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-25} textAnchor="end" height={60} />
                <YAxis width={48} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#422467" name={view === 0 ? 'Total' : 'Grams'} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}

        {view === 3 ? (
          !participantDetail ? (
            <Alert severity="info">
              Select exactly one participant in the filters to inspect meal-wise intake, food groups,
              foods and nutrient totals.
            </Alert>
          ) : (
            <Stack spacing={2}>
              <Typography variant="subtitle1" fontWeight={700}>
                {participantDetail.person?.name} ({participantDetail.person?.participantId}) ·{' '}
                {participantDetail.lines.length} food entries
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {participantDetail.byMeal.map((m) => (
                  <Chip
                    key={m.meal}
                    label={`${m.meal === 'Snack' ? 'Snacks' : m.meal}: ${m.count} · ${formatNumber(m.grams, 0)} g`}
                    variant="outlined"
                  />
                ))}
              </Stack>
              <TableContainer className="table-scroll">
                <Table size="small" sx={{ minWidth: 720 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Meal</TableCell>
                      <TableCell>Food group</TableCell>
                      <TableCell>Food item</TableCell>
                      <TableCell align="right">Grams</TableCell>
                      {nutrientList.slice(0, 5).map((n) => (
                        <TableCell key={n.code} align="right">
                          {n.shortName}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {participantDetail.lines.map((row) => (
                      <TableRow key={row.entryId}>
                        <TableCell>{row.recallDate}</TableCell>
                        <TableCell>{row.meal}</TableCell>
                        <TableCell>{row.foodGroupName}</TableCell>
                        <TableCell>{row.foodName}</TableCell>
                        <TableCell align="right">{formatNumber(row.edibleGrams, 1)}</TableCell>
                        {nutrientList.slice(0, 5).map((n) => (
                          <TableCell key={n.code} align="right">
                            {formatNutrientValue(row.nutrients?.[n.code], {
                              unitShort: n.unitShort,
                              decimals: n.code === 'ENERC' ? 0 : 1,
                            })}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Button
                size="small"
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={() => {
                  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
                  exportToXLSX(
                    participantDetail.lines.map((r) => ({
                      date: r.recallDate,
                      meal: r.meal,
                      foodGroup: r.foodGroupName,
                      food: r.foodName,
                      grams: r.edibleGrams,
                      ...Object.fromEntries(
                        nutrientList.map((n) => [n.code, r.nutrients?.[n.code] ?? null])
                      ),
                    })),
                    `participant_${participantDetail.person?.participantId}_${stamp}.xlsx`,
                    'participant'
                  );
                  enqueueSnackbar('Participant detail exported', { variant: 'success' });
                }}
              >
                Export participant Excel
              </Button>
            </Stack>
          )
        ) : !lines.length ? (
          <Alert severity="warning">
            No intake records match the current filters. Adjust project, participants, meals or food
            groups.
          </Alert>
        ) : (
          <>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              justifyContent="space-between"
              alignItems={{ xs: 'stretch', sm: 'center' }}
              sx={{ mb: 1.5 }}
            >
              <TextField
                size="small"
                placeholder="Search table…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ maxWidth: { sm: 320 }, width: '100%' }}
              />
              <Typography variant="body2" color="text.secondary">
                Showing {sortedRows.length} row(s)
              </Typography>
            </Stack>

            <TableContainer className="table-scroll">
              <Table size="small" sx={{ minWidth: view === 0 ? 640 : 880 }}>
                <TableHead>
                  <TableRow>
                    {view === 0 && (
                      <>
                        <TableCell sortDirection={orderBy === 'name' ? order : false}>
                          <TableSortLabel
                            active={orderBy === 'name'}
                            direction={orderBy === 'name' ? order : 'asc'}
                            onClick={() => toggleSort('name')}
                          >
                            Nutrient
                          </TableSortLabel>
                        </TableCell>
                        <TableCell>Code</TableCell>
                        <TableCell>Unit</TableCell>
                        <TableCell align="right">
                          <TableSortLabel
                            active={orderBy === 'total'}
                            direction={orderBy === 'total' ? order : 'asc'}
                            onClick={() => toggleSort('total')}
                          >
                            Total
                          </TableSortLabel>
                        </TableCell>
                        <TableCell align="right">Lines</TableCell>
                      </>
                    )}
                    {view === 1 && (
                      <>
                        <TableCell>Food group</TableCell>
                        <TableCell align="right">Entries</TableCell>
                        <TableCell align="right">Foods</TableCell>
                        <TableCell align="right">Grams</TableCell>
                        {nutrientList.slice(0, 6).map((n) => (
                          <TableCell key={n.code} align="right">
                            {n.shortName}
                          </TableCell>
                        ))}
                      </>
                    )}
                    {view === 2 && (
                      <>
                        <TableCell>Food item</TableCell>
                        <TableCell>Food group</TableCell>
                        <TableCell>Meals</TableCell>
                        <TableCell align="right">Grams</TableCell>
                        {nutrientList.slice(0, 5).map((n) => (
                          <TableCell key={n.code} align="right">
                            {n.shortName}
                          </TableCell>
                        ))}
                      </>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pagedRows.map((row) => (
                    <TableRow key={row.code || row.foodGroupId || row.foodId || row.entryId} hover>
                      {view === 0 && (
                        <>
                          <TableCell>{row.name}</TableCell>
                          <TableCell>{row.code}</TableCell>
                          <TableCell>{row.unit}</TableCell>
                          <TableCell align="right">
                            {formatNutrientValue(row.total, {
                              unitShort: row.unit,
                              decimals: row.code === 'ENERC' ? 0 : 1,
                            })}
                          </TableCell>
                          <TableCell align="right">{row.contributingLines}</TableCell>
                        </>
                      )}
                      {view === 1 && (
                        <>
                          <TableCell>{row.foodGroupName}</TableCell>
                          <TableCell align="right">{row.entryCount}</TableCell>
                          <TableCell align="right">{row.uniqueFoods}</TableCell>
                          <TableCell align="right">{formatNumber(row.totalGrams, 1)}</TableCell>
                          {nutrientList.slice(0, 6).map((n) => (
                            <TableCell key={n.code} align="right">
                              {formatNutrientValue(row.nutrients?.[n.code], {
                                unitShort: n.unitShort,
                                decimals: n.code === 'ENERC' ? 0 : 1,
                              })}
                            </TableCell>
                          ))}
                        </>
                      )}
                      {view === 2 && (
                        <>
                          <TableCell>{row.foodName}</TableCell>
                          <TableCell>{row.foodGroupName}</TableCell>
                          <TableCell>{row.meals}</TableCell>
                          <TableCell align="right">{formatNumber(row.totalGrams, 1)}</TableCell>
                          {nutrientList.slice(0, 5).map((n) => (
                            <TableCell key={n.code} align="right">
                              {formatNutrientValue(row.nutrients?.[n.code], {
                                unitShort: n.unitShort,
                                decimals: n.code === 'ENERC' ? 0 : 1,
                              })}
                            </TableCell>
                          ))}
                        </>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={sortedRows.length}
              page={page}
              onPageChange={(_, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={PAGE_SIZE_OPTIONS}
            />
          </>
        )}
      </Paper>

      <CustomReportDialog
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        projects={projects}
        participants={participants}
        recalls={recalls}
        entries={entries}
        foods={foods}
        foodGroups={foodGroups}
        nutrients={nutrients}
        initialFilters={filters}
        onExported={(count) =>
          enqueueSnackbar(`Custom Excel report generated (${count} record(s))`, {
            variant: 'success',
          })
        }
      />
    </Box>
  );
}
