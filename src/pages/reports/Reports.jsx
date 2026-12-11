import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import {
  calculateDietDiversityScore,
  calculateFoodGroupGrams,
  calculateParticipantTotals,
  calculateProjectTotals,
  calculateRecipeNutrients,
  calculateRecallSummary,
  aggregateNutrients,
  calculateFoodEntryNutrients,
} from '../../services/calculation.js';
import { formatNutrientValue } from '../../utils/formatters.js';

const CHART_NUTRIENTS = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FE', 'CA'];

function TabPanel({ value, index, children }) {
  if (value !== index) return null;
  return <Box pt={2}>{children}</Box>;
}

export default function Reports() {
  const [searchParams, setSearchParams] = useSearchParams();
  useAuth();
  useData();

  const [tab, setTab] = useState(0);
  const [projects, setProjects] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [recalls, setRecalls] = useState([]);
  const [entries, setEntries] = useState([]);
  const [foods, setFoods] = useState([]);
  const [nutrients, setNutrients] = useState([]);
  const [foodGroups, setFoodGroups] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [baskets, setBaskets] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const [projectId, setProjectId] = useState(searchParams.get('projectId') || '');
  const [participantId, setParticipantId] = useState(
    searchParams.get('participantId') || ''
  );
  const [recallId, setRecallId] = useState('');
  const [rdaProfile, setRdaProfile] = useState('adultFemale');

  const load = useCallback(async () => {
    setLoading(true);
    const [
      projRes,
      partRes,
      recallRes,
      entryRes,
      foodRes,
      nutRes,
      groupRes,
      recipeRes,
      basketRes,
      settingsRes,
    ] = await Promise.all([
      api.getProjects(),
      api.getParticipants(),
      api.getRecalls(),
      api.getFoodEntries(),
      api.getFoods(),
      api.getNutrients(),
      api.getFoodGroups(),
      api.getRecipes(),
      api.getBaskets(),
      api.getSettings(),
    ]);
    setProjects(projRes.data || []);
    setParticipants(partRes.data || []);
    setRecalls(recallRes.data || []);
    setEntries(entryRes.data || []);
    setFoods(foodRes.data || []);
    setNutrients(nutRes.data || []);
    setFoodGroups(groupRes.data || []);
    setRecipes(recipeRes.data || []);
    setBaskets(basketRes.data || []);
    setSettings(settingsRes.data || null);

    if (!projectId && (projRes.data || []).length) {
      const first = projRes.data.find((p) => p.status === 'active') || projRes.data[0];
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

  const projectRecalls = useMemo(
    () =>
      recalls.filter((r) => {
        if (projectId && r.projectId !== projectId) return false;
        if (participantId && r.participantId !== participantId) return false;
        return true;
      }),
    [recalls, projectId, participantId]
  );

  useEffect(() => {
    if (participantId && !projectParticipants.some((p) => p.participantId === participantId)) {
      setParticipantId('');
    }
  }, [participantId, projectParticipants]);

  useEffect(() => {
    if (recallId && !projectRecalls.some((r) => r.recallId === recallId)) {
      setRecallId(projectRecalls[0]?.recallId || '');
    } else if (!recallId && projectRecalls.length) {
      setRecallId(projectRecalls[0].recallId);
    }
  }, [projectRecalls, recallId]);

  const updateProject = (value) => {
    setProjectId(value);
    setParticipantId('');
    setRecallId('');
    const next = new URLSearchParams(searchParams);
    if (value) next.set('projectId', value);
    else next.delete('projectId');
    next.delete('participantId');
    setSearchParams(next);
  };

  const updateParticipant = (value) => {
    setParticipantId(value);
    setRecallId('');
    const next = new URLSearchParams(searchParams);
    if (value) next.set('participantId', value);
    else next.delete('participantId');
    setSearchParams(next);
  };

  const foodById = useMemo(
    () => Object.fromEntries(foods.map((f) => [f.foodId, f])),
    [foods]
  );

  const nutrientMeta = useMemo(
    () => Object.fromEntries(nutrients.map((n) => [n.code, n])),
    [nutrients]
  );

  const projectTotals = useMemo(() => {
    if (!projectId) return null;
    return calculateProjectTotals(
      projectId,
      participants,
      recalls,
      entries,
      foods,
      nutrients
    );
  }, [projectId, participants, recalls, entries, foods, nutrients]);

  const participantTotals = useMemo(() => {
    if (!participantId) return null;
    return calculateParticipantTotals(
      participantId,
      recalls,
      entries,
      foods,
      nutrients
    );
  }, [participantId, recalls, entries, foods, nutrients]);

  const selectedRecall = useMemo(
    () => recalls.find((r) => r.recallId === recallId) || null,
    [recalls, recallId]
  );

  const recallSummary = useMemo(() => {
    if (!selectedRecall) return null;
    return calculateRecallSummary(selectedRecall, entries, foods, nutrients);
  }, [selectedRecall, entries, foods, nutrients]);

  const foodWise = useMemo(() => {
    const relevantRecallIds = new Set(projectRecalls.map((r) => r.recallId));
    const map = {};
    for (const e of entries) {
      if (!relevantRecallIds.has(e.recallId)) continue;
      const food = foodById[e.foodId];
      if (!map[e.foodId]) {
        map[e.foodId] = {
          foodId: e.foodId,
          name: food?.name || e.foodId,
          grams: 0,
          count: 0,
        };
      }
      map[e.foodId].grams += Number(e.grams) || 0;
      map[e.foodId].count += 1;
    }
    return Object.values(map).sort((a, b) => b.grams - a.grams);
  }, [entries, projectRecalls, foodById]);

  const mealWise = useMemo(() => {
    if (!recallSummary) return [];
    return Object.values(recallSummary.meals || {}).map((m) => ({
      meal: m.meal,
      entryCount: m.entryCount,
      energy: m.totals?.ENERC ?? 0,
      protein: m.totals?.PROTCNT ?? 0,
      incomplete: m.incomplete,
    }));
  }, [recallSummary]);

  const foodGroupData = useMemo(() => {
    const relevantRecallIds = new Set(projectRecalls.map((r) => r.recallId));
    const relevantEntries = entries.filter((e) => relevantRecallIds.has(e.recallId));
    const grams = calculateFoodGroupGrams(relevantEntries, foods, foodGroups);
    return Object.values(grams)
      .filter((g) => g.grams > 0)
      .map((g) => ({ name: g.name, grams: Math.round(g.grams) }))
      .sort((a, b) => b.grams - a.grams);
  }, [projectRecalls, entries, foods, foodGroups]);

  const dietDiversity = useMemo(() => {
    const relevantRecallIds = new Set(
      (participantId
        ? recalls.filter((r) => r.participantId === participantId)
        : projectRecalls
      ).map((r) => r.recallId)
    );
    const relevantEntries = entries.filter((e) => relevantRecallIds.has(e.recallId));
    const grams = calculateFoodGroupGrams(relevantEntries, foods, foodGroups);
    return calculateDietDiversityScore(grams, settings?.dietDiversity);
  }, [
    participantId,
    recalls,
    projectRecalls,
    entries,
    foods,
    foodGroups,
    settings,
  ]);

  const missingData = useMemo(() => {
    const rows = [];
    for (const food of foods) {
      const missing = [];
      for (const n of nutrients) {
        const cell = food.nutrients?.[n.code];
        if (!cell || cell.missing || cell.value === null || cell.value === undefined) {
          missing.push(n.code);
        }
      }
      if (missing.length) {
        rows.push({
          foodId: food.foodId,
          name: food.name,
          code: food.code,
          missingCount: missing.length,
          missing: missing.join(', '),
        });
      }
    }
    return rows.sort((a, b) => b.missingCount - a.missingCount);
  }, [foods, nutrients]);

  const rdaProfileMeta =
    settings?.dietaryRecommendations?.profiles?.[rdaProfile] || null;
  const rda =
    rdaProfileMeta?.values ||
    settings?.dietaryRecommendations?.[rdaProfile] ||
    {};

  const vsRdaRows = useMemo(() => {
    // Prefer true average daily intake — never mislabel sum-of-participants as average
    const averages =
      participantTotals?.averages ||
      projectTotals?.meanOfParticipantAverages ||
      {};
    return CHART_NUTRIENTS.map((code) => {
      const observed = averages[code];
      const recommended = rda[code];
      const meta = nutrientMeta[code];
      const pct =
        recommended && observed != null && Number.isFinite(Number(observed))
          ? Math.round((Number(observed) / Number(recommended)) * 1000) / 10
          : null;
      return {
        code,
        name: meta?.shortName || code,
        observed,
        recommended,
        percent: pct,
        incomplete:
          participantTotals?.incompleteByCode?.[code] ||
          projectTotals?.incompleteByCode?.[code],
      };
    });
  }, [participantTotals, projectTotals, rda, nutrientMeta]);

  const projectChartData = useMemo(() => {
    if (!projectTotals) return [];
    return CHART_NUTRIENTS.map((code) => ({
      name: nutrientMeta[code]?.shortName || code,
      total: projectTotals.totals?.[code] ?? 0,
    }));
  }, [projectTotals, nutrientMeta]);

  const recipeRows = useMemo(
    () =>
      recipes
        .filter((r) => !projectId || r.projectId === projectId || !r.projectId)
        .map((r) => {
          const calc = calculateRecipeNutrients(r, foods, nutrients);
          return {
            recipeId: r.recipeId,
            name: r.name,
            status: r.status,
            energy: calc.totals.ENERC,
            protein: calc.totals.PROTCNT,
            incomplete: calc.incomplete,
          };
        }),
    [recipes, projectId, foods, nutrients]
  );

  const basketRows = useMemo(
    () =>
      baskets
        .filter((b) => !projectId || b.projectId === projectId)
        .map((b) => {
          const contribs = (b.items || []).map((item) =>
            calculateFoodEntryNutrients(
              { foodId: item.foodId, grams: item.grams },
              foodById[item.foodId],
              nutrients
            )
          );
          const agg = aggregateNutrients(contribs);
          return {
            basketId: b.basketId,
            name: b.name,
            items: (b.items || []).length,
            energy: agg.totals.ENERC,
            incomplete: agg.incomplete,
          };
        }),
    [baskets, projectId, foodById, nutrients]
  );

  if (loading) {
    return <Alert severity="info">Loading report data…</Alert>;
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" mb={0.5}>
        Reports
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={2}>
        Nutrient dashboards, food-group summaries, and RDA comparisons
      </Typography>

      <Stack
        className="gi-toolbar"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        mb={2}
      >
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 220 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Project</InputLabel>
          <Select
            label="Project"
            value={projectId}
            onChange={(e) => updateProject(e.target.value)}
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
          sx={{ minWidth: { xs: 0, sm: 200 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Participant</InputLabel>
          <Select
            label="Participant"
            value={participantId}
            onChange={(e) => updateParticipant(e.target.value)}
          >
            <MenuItem value="">All in project</MenuItem>
            {projectParticipants.map((p) => (
              <MenuItem key={p.participantId} value={p.participantId}>
                {p.name} ({p.participantId})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Recall</InputLabel>
          <Select
            label="Recall"
            value={recallId}
            onChange={(e) => setRecallId(e.target.value)}
          >
            {projectRecalls.map((r) => (
              <MenuItem key={r.recallId} value={r.recallId}>
                {r.recallId} · {r.date}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>RDA profile</InputLabel>
          <Select
            label="RDA profile"
            value={rdaProfile}
            onChange={(e) => setRdaProfile(e.target.value)}
          >
            <MenuItem value="adultFemale">Adult female</MenuItem>
            <MenuItem value="adultMale">Adult male</MenuItem>
            <MenuItem value="child">Child</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label="Project dashboard" />
        <Tab label="Participant" />
        <Tab label="Food-wise" />
        <Tab label="Meal-wise" />
        <Tab label="Recall day" />
        <Tab label="Food groups" />
        <Tab label="Diet diversity" />
        <Tab label="Recipes" />
        <Tab label="Baskets" />
        <Tab label="Missing data" />
        <Tab label="vs RDA" />
      </Tabs>

      <TabPanel value={tab} index={0}>
        {!projectTotals ? (
          <Alert severity="info">Select a project.</Alert>
        ) : (
          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
              <Alert severity="info" sx={{ flex: 1, minWidth: { xs: 0, sm: 180 } }}>
                Participants: {projectTotals.participantCount}
              </Alert>
              <Alert severity="info" sx={{ flex: 1, minWidth: { xs: 0, sm: 180 } }}>
                Incomplete nutrients: {projectTotals.missingNutrientCodes.length}
              </Alert>
            </Stack>
            <Box sx={{ height: 300, width: '100%', minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" name="Project total" fill="#0D3B66" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Stack>
        )}
      </TabPanel>

      <TabPanel value={tab} index={1}>
        {!participantId || !participantTotals ? (
          <Alert severity="info">Select a participant to view nutrient averages.</Alert>
        ) : (
          <>
            <Typography variant="body2" mb={1}>
              Recall days: {participantTotals.recallCount}
            </Typography>
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 480 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Nutrient</TableCell>
                    <TableCell align="right">Average / day</TableCell>
                    <TableCell align="right">Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {CHART_NUTRIENTS.map((code) => (
                    <TableRow key={code}>
                      <TableCell>{nutrientMeta[code]?.name || code}</TableCell>
                      <TableCell align="right">
                        {formatNutrientValue(participantTotals.averages[code], {
                          unitShort: nutrientMeta[code]?.unitShort,
                          missing: !!participantTotals.incompleteByCode?.[code],
                        })}
                      </TableCell>
                      <TableCell align="right">
                        {formatNutrientValue(participantTotals.totals[code], {
                          missing: !!participantTotals.incompleteByCode?.[code],
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </TabPanel>

      <TabPanel value={tab} index={2}>
        {foodWise.length === 0 ? (
          <Alert severity="info">No food entries for the current filters.</Alert>
        ) : (
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 480 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Food</TableCell>
                  <TableCell align="right">Times</TableCell>
                  <TableCell align="right">Total g</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {foodWise.map((row) => (
                  <TableRow key={row.foodId}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell align="right">{row.count}</TableCell>
                    <TableCell align="right">{row.grams.toFixed(0)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TabPanel>

      <TabPanel value={tab} index={3}>
        {!recallSummary ? (
          <Alert severity="info">Select a recall day.</Alert>
        ) : (
          <Box height={300}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mealWise}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="meal" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="energy" name="Energy (kcal)" fill="#0D3B66" />
                <Bar dataKey="protein" name="Protein (g)" fill="#1B9AAA" />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
      </TabPanel>

      <TabPanel value={tab} index={4}>
        {!recallSummary ? (
          <Alert severity="info">Select a recall.</Alert>
        ) : (
          <>
            <Typography variant="subtitle1" mb={1}>
              {recallSummary.recallId} · {recallSummary.date} · {recallSummary.entryCount}{' '}
              entries
            </Typography>
            {recallSummary.incomplete && (
              <Alert severity="warning" sx={{ mb: 1 }}>
                Incomplete nutrients: {recallSummary.missingNutrientCodes.join(', ')}
              </Alert>
            )}
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 480 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Nutrient</TableCell>
                    <TableCell align="right">Day total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {CHART_NUTRIENTS.map((code) => (
                    <TableRow key={code}>
                      <TableCell>{nutrientMeta[code]?.name || code}</TableCell>
                      <TableCell align="right">
                        {formatNutrientValue(recallSummary.totals[code], {
                          unitShort: nutrientMeta[code]?.unitShort,
                          missing: !!recallSummary.incompleteByCode?.[code],
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </TabPanel>

      <TabPanel value={tab} index={5}>
        {foodGroupData.length === 0 ? (
          <Alert severity="info">No food-group grams for filters.</Alert>
        ) : (
          <Box height={320}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={foodGroupData} layout="vertical" margin={{ left: 100 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis type="category" dataKey="name" width={100} />
                <Tooltip />
                <Bar dataKey="grams" name="Grams" fill="#1B9AAA" />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
      </TabPanel>

      <TabPanel value={tab} index={6}>
        <Alert severity="info" sx={{ mb: 2 }}>
          {dietDiversity.disclaimer}
        </Alert>
        <Typography variant="h6" mb={1}>
          Score: {dietDiversity.score} / {dietDiversity.maxScore} ({dietDiversity.percent}%)
        </Typography>
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 480 }}>
            <TableHead>
              <TableRow>
                <TableCell>Food group</TableCell>
                <TableCell align="right">Grams</TableCell>
                <TableCell align="right">Min</TableCell>
                <TableCell>Met</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {dietDiversity.details.map((d) => (
                <TableRow key={d.foodGroupId}>
                  <TableCell>{d.name}</TableCell>
                  <TableCell align="right">{d.grams.toFixed(0)}</TableCell>
                  <TableCell align="right">{d.minGrams}</TableCell>
                  <TableCell>{d.met ? 'Yes' : 'No'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </TabPanel>

      <TabPanel value={tab} index={7}>
        {recipeRows.length === 0 ? (
          <Alert severity="info">No recipes for this filter.</Alert>
        ) : (
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 520 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Recipe</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Energy</TableCell>
                  <TableCell align="right">Protein</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recipeRows.map((r) => (
                  <TableRow key={r.recipeId}>
                    <TableCell>{r.name}</TableCell>
                    <TableCell>{r.status}</TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(r.energy, { missing: r.incomplete })}
                    </TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(r.protein, { missing: r.incomplete })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TabPanel>

      <TabPanel value={tab} index={8}>
        {basketRows.length === 0 ? (
          <Alert severity="info">No baskets for this project.</Alert>
        ) : (
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 480 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Basket</TableCell>
                  <TableCell align="right">Items</TableCell>
                  <TableCell align="right">Energy</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {basketRows.map((b) => (
                  <TableRow key={b.basketId}>
                    <TableCell>{b.name}</TableCell>
                    <TableCell align="right">{b.items}</TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(b.energy, { missing: b.incomplete })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TabPanel>

      <TabPanel value={tab} index={9}>
        {missingData.length === 0 ? (
          <Alert severity="success">No missing nutrient values flagged in foods.</Alert>
        ) : (
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Food</TableCell>
                  <TableCell>Code</TableCell>
                  <TableCell align="right">Missing #</TableCell>
                  <TableCell>Codes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {missingData.map((row) => (
                  <TableRow key={row.foodId}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.code}</TableCell>
                    <TableCell align="right">{row.missingCount}</TableCell>
                    <TableCell>{row.missing}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TabPanel>

      <TabPanel value={tab} index={10}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, overflowWrap: 'anywhere' }}>
          Source: {rdaProfileMeta?.source || settings?.dietaryRecommendations?.source || '—'}{' '}
          v{rdaProfileMeta?.version || settings?.dietaryRecommendations?.version || '—'} ·
          Category: {rdaProfileMeta?.category || rdaProfile} · Age group:{' '}
          {rdaProfileMeta?.ageGroup || '—'} · Sex: {rdaProfileMeta?.sex || '—'} · Life stage:{' '}
          {rdaProfileMeta?.lifeStage || '—'}. Observed values use average daily intake (participant)
          or mean of participant averages (project).
        </Typography>
        <Box sx={{ height: { xs: 260, sm: 300 }, mb: 2, width: '100%', minWidth: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={vsRdaRows.map((r) => ({
                name: r.name,
                percent: r.percent ?? 0,
              }))}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis unit="%" width={40} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="percent" name="% of RDA" fill="#0D3B66" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto', maxWidth: '100%' }}>
          <Table size="small" sx={{ minWidth: 560 }}>
            <TableHead>
              <TableRow>
                <TableCell>Nutrient</TableCell>
                <TableCell align="right">Observed</TableCell>
                <TableCell align="right">RDA</TableCell>
                <TableCell align="right">%</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {vsRdaRows.map((row) => (
                <TableRow key={row.code}>
                  <TableCell>{row.name}</TableCell>
                  <TableCell align="right">
                    {formatNutrientValue(row.observed, { missing: row.incomplete })}
                  </TableCell>
                  <TableCell align="right">
                    {formatNutrientValue(row.recommended)}
                  </TableCell>
                  <TableCell align="right">
                    {row.percent == null ? '—' : `${row.percent}%`}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </TabPanel>
    </Box>
  );
}
