import { useMemo, useState } from 'react';
import {
  Box,
  Checkbox,
  Chip,
  FormControl,
  FormControlLabel,
  InputLabel,
  LinearProgress,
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
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../../context/DataContext';
import { formatDate, formatNumber } from '../../utils/formatters';
import {
  calculateDietDiversityScore,
  calculateFoodGroupGrams,
  stampCalculation,
} from '../../services/calculation';
import PageHeader from '../../components/common/PageHeader';

export default function DietDiversity() {
  const {
    projects = [],
    participants = [],
    recalls = [],
    foodEntries = [],
    foods = [],
    foodGroups = [],
    settings = {},
    meta = {},
  } = useData();

  const diversityConfig =
    settings?.diversityConfig || settings?.dietDiversity || {
      scoringMethod: 'count_groups_meeting_min_grams',
      maxScore: 12,
      useGroupMinGrams: true,
      disclaimer: 'Diet diversity score from configured minimum grams',
      groups: foodGroups.map((g) => ({
        foodGroupId: g.id,
        minGrams: g.diversityMinGrams,
      })),
    };

  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [participantId, setParticipantId] = useState('');
  const [recallId, setRecallId] = useState('all');

  const filteredParticipants = useMemo(
    () => participants.filter((p) => !projectId || p.projectId === projectId),
    [participants, projectId]
  );

  // Auto-pick first participant when project changes
  const effectiveParticipantId =
    participantId || filteredParticipants[0]?.participantId || '';

  const filteredRecalls = useMemo(
    () =>
      recalls.filter(
        (r) =>
          (!projectId || r.projectId === projectId) &&
          (!effectiveParticipantId || r.participantId === effectiveParticipantId)
      ),
    [recalls, projectId, effectiveParticipantId]
  );

  const scopedEntries = useMemo(() => {
    const recallIds = new Set(
      (recallId !== 'all'
        ? recalls.filter((r) => r.recallId === recallId)
        : filteredRecalls
      ).map((r) => r.recallId)
    );
    return foodEntries.filter((e) => recallIds.has(e.recallId));
  }, [foodEntries, recalls, filteredRecalls, recallId]);

  const result = useMemo(() => {
    const gramsMap = calculateFoodGroupGrams(scopedEntries, foods, foodGroups);
    const score = calculateDietDiversityScore(gramsMap, diversityConfig);
    return stampCalculation(score, meta.referenceVersion || settings?.app?.referenceVersion);
  }, [scopedEntries, foods, foodGroups, diversityConfig, meta, settings]);

  const chartData = useMemo(
    () =>
      (result.details || []).map((d) => ({
        name: d.name,
        grams: d.grams,
        minGrams: d.minGrams,
        met: d.met,
      })),
    [result]
  );

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', width: '100%', minWidth: 0 }}>
      <PageHeader
        title="Diet Diversity"
        subtitle="Group-count score from configured minimum grams per food group"
      />

      <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, mb: 2 }}>
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
        >
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 200 }, width: { xs: '100%', md: 'auto' } }}
          >
            <InputLabel id="dd-prj">Project</InputLabel>
            <Select
              labelId="dd-prj"
              label="Project"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setParticipantId('');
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
            <InputLabel id="dd-part">Participant</InputLabel>
            <Select
              labelId="dd-part"
              label="Participant"
              value={effectiveParticipantId}
              onChange={(e) => {
                setParticipantId(e.target.value);
                setRecallId('all');
              }}
            >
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
            <InputLabel id="dd-rec">Recall</InputLabel>
            <Select
              labelId="dd-rec"
              label="Recall"
              value={recallId}
              onChange={(e) => setRecallId(e.target.value)}
            >
              <MenuItem value="all">All participant recalls</MenuItem>
              {filteredRecalls.map((r) => (
                <MenuItem key={r.recallId} value={r.recallId}>
                  {r.recallId} · {formatDate(r.date)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '280px 1fr' },
          gap: 2,
          mb: 3,
        }}
      >
        <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="overline" color="text.secondary">
            Diversity score
          </Typography>
          <Typography variant="h2" fontWeight={700} color="primary.main">
            {result.score}
            <Typography component="span" variant="h5" color="text.secondary">
              /{result.maxScore}
            </Typography>
          </Typography>
          <Box sx={{ mt: 2, mb: 1 }}>
            <LinearProgress
              variant="determinate"
              value={Math.min(100, result.percent || 0)}
              sx={{ height: 10, borderRadius: 1 }}
            />
          </Box>
          <Typography variant="body2" color="text.secondary">
            {formatNumber(result.percent, 1)}% of max · {result.scoringMethod}
          </Typography>
          <Chip
            sx={{ mt: 2 }}
            size="small"
            label={`Ref ${result.referenceVersion || '—'}`}
            variant="outlined"
          />
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, height: 320 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Grams vs minimum threshold
          </Typography>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" hide />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="grams" name="Grams">
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.met ? '#2A9D8F' : '#E76F51'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Paper>
      </Box>

      <Typography variant="h6" gutterBottom>
        Group checklist
      </Typography>
      <TableContainer className="table-scroll" component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">Met</TableCell>
              <TableCell>Food group</TableCell>
              <TableCell align="right">Grams</TableCell>
              <TableCell align="right">Min grams</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(result.details || []).map((d) => (
              <TableRow key={d.foodGroupId}>
                <TableCell padding="checkbox">
                  <FormControlLabel
                    control={<Checkbox checked={d.met} readOnly disableRipple />}
                    label=""
                  />
                </TableCell>
                <TableCell>{d.name}</TableCell>
                <TableCell align="right">{formatNumber(d.grams, 1)}</TableCell>
                <TableCell align="right">{formatNumber(d.minGrams, 0)}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    color={d.met ? 'success' : 'default'}
                    variant={d.met ? 'filled' : 'outlined'}
                    label={d.met ? 'Counted' : 'Below minimum'}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
        Calculated at{' '}
        {formatDate(result.calculatedAt, { dateStyle: 'medium', timeStyle: 'short' })} · Method:{' '}
        {result.scoringMethod}
      </Typography>
    </Box>
  );
}
