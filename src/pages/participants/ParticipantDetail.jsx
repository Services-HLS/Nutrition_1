import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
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
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import {
  calculateParticipantTotals,
} from '../../services/calculation.js';
import { formatNutrientValue } from '../../utils/formatters.js';

function PaperAssign({ projects, assignProjectId, setAssignProjectId, assigning, onAssign }) {
  return (
    <Box
      sx={{
        p: { xs: 1.5, sm: 2 },
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: '#fff',
      }}
    >
      <Typography variant="h6" sx={{ mb: 0.5 }}>
        Add to a project
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        This participant was analysed individually. Add them to a project when needed.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }}>
        <FormControl size="small" sx={{ minWidth: { xs: 0, sm: 240 }, width: { xs: '100%', sm: 'auto' } }}>
          <InputLabel id="assign-prj">Project</InputLabel>
          <Select
            labelId="assign-prj"
            label="Project"
            value={assignProjectId}
            onChange={(e) => setAssignProjectId(e.target.value)}
          >
            {projects.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button variant="contained" onClick={onAssign} disabled={assigning}>
          {assigning ? 'Adding…' : 'Add to project'}
        </Button>
      </Stack>
    </Box>
  );
}

export default function ParticipantDetail() {
  const { id: participantId } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  useAuth();
  const { refresh } = useData();

  const [participant, setParticipant] = useState(null);
  const [project, setProject] = useState(null);
  const [recalls, setRecalls] = useState([]);
  const [entries, setEntries] = useState([]);
  const [foods, setFoods] = useState([]);
  const [nutrients, setNutrients] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [assignProjectId, setAssignProjectId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [partRes, recallRes, entryRes, foodRes, nutRes, settingsRes] = await Promise.all([
      api.getParticipant(participantId),
      api.getRecalls({ participantId }),
      api.getFoodEntries(),
      api.getFoods(),
      api.getNutrients(),
      api.getSettings(),
    ]);

    if (partRes.error) {
      enqueueSnackbar(partRes.error.message, { variant: 'error' });
      setParticipant(null);
      setLoading(false);
      return;
    }

    setParticipant(partRes.data);
    setRecalls(recallRes.data || []);
    setFoods(foodRes.data || []);
    setNutrients(nutRes.data || []);
    if (!settingsRes.error) setSettings(settingsRes.data);

    const recallIds = new Set((recallRes.data || []).map((r) => r.recallId));
    setEntries((entryRes.data || []).filter((e) => recallIds.has(e.recallId)));

    if (partRes.data.projectId) {
      const projRes = await api.getProject(partRes.data.projectId);
      if (!projRes.error) setProject(projRes.data);
    } else {
      setProject(null);
    }
    const projList = await api.getProjects();
    if (!projList.error) setProjects((projList.data || []).filter((p) => p.status === 'active'));
    setLoading(false);
  }, [enqueueSnackbar, participantId]);

  useEffect(() => {
    load();
  }, [load]);

  const foodById = useMemo(
    () => Object.fromEntries(foods.map((f) => [f.foodId, f])),
    [foods]
  );

  const calc = useMemo(() => {
    if (!participant) return null;
    return calculateParticipantTotals(
      participant.participantId,
      recalls,
      entries,
      foods,
      nutrients
    );
  }, [participant, recalls, entries, foods, nutrients]);

  const entrySummary = useMemo(() => {
    const map = {};
    for (const e of entries) {
      const food = foodById[e.foodId];
      const key = e.foodId;
      if (!map[key]) {
        map[key] = {
          foodId: e.foodId,
          name: food?.name || e.foodId,
          count: 0,
          grams: 0,
        };
      }
      map[key].count += 1;
      map[key].grams += Number(e.grams) || 0;
    }
    return Object.values(map).sort((a, b) => b.grams - a.grams);
  }, [entries, foodById]);

  const keyNutrients = useMemo(
    () =>
      nutrients.filter((n) =>
        ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FE', 'CA', 'VITA', 'VITC'].includes(n.code)
      ),
    [nutrients]
  );

  const rdaProfile = useMemo(() => {
    const profiles = settings?.dietaryRecommendations?.profiles || {};
    const key = participant?.rdaProfileKey;
    if (key && profiles[key]) return profiles[key];
    if (participant?.age != null && Number(participant.age) < 18) return profiles.child;
    if (participant?.sex === 'M') return profiles.adultMale;
    return profiles.adultFemale;
  }, [settings, participant]);

  const adequacyRows = useMemo(() => {
    if (!calc || !rdaProfile?.values) return [];
    return keyNutrients.map((n) => {
      const daily = calc.averages?.[n.code] ?? null;
      const rda = rdaProfile.values[n.code];
      const pct = daily != null && rda ? (daily / rda) * 100 : null;
      return { code: n.code, name: n.shortName || n.name, unit: n.unitShort, daily, rda, pct };
    });
  }, [calc, rdaProfile, keyNutrients]);

  const clearFlag = async () => {
    const res = await api.clearParticipantFlag(participant.participantId);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Recalculation flag cleared', { variant: 'success' });
    await load();
    if (typeof refresh === 'function') refresh();
  };

  if (loading) return <Alert severity="info">Loading participant…</Alert>;

  if (!participant) {
    return (
      <Alert
        severity="warning"
        action={
          <Button color="inherit" size="small" onClick={() => navigate('/participants')}>
            Back
          </Button>
        }
      >
        Participant not found.
      </Alert>
    );
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" mb={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/participants')}>
          Participants
        </Button>
      </Stack>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        spacing={2}
        mb={3}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h4" component="h1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              {participant.name}
            </Typography>
            <Chip
              size="small"
              label={participant.status}
              color={participant.status === 'active' ? 'success' : 'default'}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {participant.participantId} · Age {participant.age} · Sex {participant.sex}
            {participant.activityLevel ? ` · Activity ${participant.activityLevel}` : ''}
            {participant.reproductiveStatus && participant.reproductiveStatus !== 'none'
              ? ` · ${participant.reproductiveStatus}`
              : ''}
            {project ? ` · ${project.name}` : ''}
          </Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            RDA profile: {rdaProfile?.label || participant.rdaProfileKey || '—'}
            {participant.heightCm != null ? ` · Height ${participant.heightCm} cm` : ''}
            {participant.weightKg != null ? ` · Weight ${participant.weightKg} kg` : ''}
          </Typography>
          {participant.metadata && Object.keys(participant.metadata).length > 0 && (
            <Typography variant="body2" mt={0.5}>
              {Object.entries(participant.metadata)
                .filter(([, v]) => v != null && v !== '')
                .map(([k, v]) => `${k}: ${v}`)
                .join(' · ')}
            </Typography>
          )}
          {(participant.flaggedAfterVersionChange || participant.needsRecalculation) && (
            <Alert
              severity="warning"
              sx={{ mt: 1.5 }}
              action={
                <Button color="inherit" size="small" onClick={clearFlag}>
                  Clear flag
                </Button>
              }
            >
              Flagged after reference version change — review intakes and recalculate before reporting.
            </Alert>
          )}
        </Box>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          flexWrap="wrap"
          useFlexGap
          sx={{ width: { xs: '100%', md: 'auto' } }}
        >
          <Button
            variant="outlined"
            component={RouterLink}
            to={`/recalls?participantId=${participant.participantId}`}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Open recalls
          </Button>
          <Button
            variant="contained"
            component={RouterLink}
            to={`/reports?participantId=${participant.participantId}${participant.projectId ? `&projectId=${participant.projectId}` : ''}`}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Nutrient report
          </Button>
        </Stack>
      </Stack>

      <Stack spacing={3}>
        {!participant.projectId && (
          <PaperAssign
            projects={projects}
            assignProjectId={assignProjectId}
            setAssignProjectId={setAssignProjectId}
            assigning={assigning}
            onAssign={async () => {
              if (!assignProjectId) {
                enqueueSnackbar('Choose a project first', { variant: 'warning' });
                return;
              }
              setAssigning(true);
              const res = await api.updateParticipant(participant.participantId, { projectId: assignProjectId });
              if (!res.error) {
                for (const recall of recalls) {
                  await api.updateRecall(recall.recallId, { projectId: assignProjectId });
                }
              }
              setAssigning(false);
              if (res.error) {
                enqueueSnackbar(res.error.message, { variant: 'error' });
                return;
              }
              enqueueSnackbar('Participant added to the project', { variant: 'success' });
              await load();
              if (typeof refresh === 'function') refresh();
            }}
          />
        )}
        <Box>
          <Typography variant="h6" mb={1}>
            Adequacy vs RDA (avg / day)
          </Typography>
          <Alert severity="info" sx={{ mb: 1.5 }}>
            Sample RDA profiles for demonstration. Pregnant/lactating status is stored for display;
            profile selection currently uses age/sex keys.
          </Alert>
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 520 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Nutrient</TableCell>
                  <TableCell align="right">Intake / day</TableCell>
                  <TableCell align="right">RDA</TableCell>
                  <TableCell align="right">% RDA</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {adequacyRows.map((row) => (
                  <TableRow key={row.code}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(row.daily, { unitShort: row.unit })}
                    </TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(row.rda, { unitShort: row.unit })}
                    </TableCell>
                    <TableCell align="right">
                      {row.pct == null ? '—' : (
                        <Chip
                          size="small"
                          label={`${row.pct.toFixed(0)}%`}
                          color={row.pct >= 100 ? 'success' : row.pct >= 70 ? 'warning' : 'error'}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <Box>
          <Typography variant="h6" mb={1}>
            Recall history ({recalls.length})
          </Typography>
          {recalls.length === 0 ? (
            <Alert severity="info">No recalls recorded for this participant.</Alert>
          ) : (
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 520 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Recall ID</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Sequence</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Entries</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recalls.map((r) => {
                    const count = entries.filter((e) => e.recallId === r.recallId).length;
                    return (
                      <TableRow key={r.recallId} hover>
                        <TableCell>{r.recallId}</TableCell>
                        <TableCell>{r.date}</TableCell>
                        <TableCell>{r.sequence}</TableCell>
                        <TableCell>
                          <Chip size="small" label={r.status} />
                        </TableCell>
                        <TableCell>{count}</TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            component={RouterLink}
                            to={`/recalls/${r.recallId}`}
                          >
                            Open
                          </Button>
                        </TableCell>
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
            Food entries summary
          </Typography>
          {entrySummary.length === 0 ? (
            <Alert severity="info">No food entries yet.</Alert>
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
                  {entrySummary.slice(0, 15).map((row) => (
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
        </Box>

        <Box>
          <Typography variant="h6" mb={1}>
            Calculated nutrient averages (per recall day)
          </Typography>
          {!calc || calc.recallCount === 0 ? (
            <Alert severity="info">Insufficient recall data for calculation.</Alert>
          ) : (
            <>
              {calc.incomplete && (
                <Alert severity="warning" sx={{ mb: 1 }}>
                  Some nutrients are incomplete (missing values treated as unknown, not zero).
                  Missing: {calc.missingNutrientCodes.slice(0, 8).join(', ')}
                  {calc.missingNutrientCodes.length > 8 ? '…' : ''}
                </Alert>
              )}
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
                    {keyNutrients.map((n) => (
                      <TableRow key={n.code}>
                        <TableCell>
                          {n.shortName || n.name} ({n.unitShort})
                        </TableCell>
                        <TableCell align="right">
                          {formatNutrientValue(calc.averages[n.code], {
                            missing: !!calc.incompleteByCode?.[n.code],
                          })}
                        </TableCell>
                        <TableCell align="right">
                          {formatNutrientValue(calc.totals[n.code], {
                            missing: !!calc.incompleteByCode?.[n.code],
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
      </Stack>
    </Box>
  );
}
