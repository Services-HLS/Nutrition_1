import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormGroup,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
  Chip,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import {
  DEFAULT_FOOD_GROUP_IDS,
  DEFAULT_NUTRIENT_CODES,
  MEAL_OPTIONS,
  buildExportSheets,
  buildReportLines,
} from './reportEngine.js';
import { exportToXLSXMultiSheet } from '../../services/importExport.js';

export default function CustomReportDialog({
  open,
  onClose,
  projects = [],
  participants = [],
  recalls = [],
  entries = [],
  foods = [],
  foodGroups = [],
  nutrients = [],
  initialFilters = {},
  onExported,
}) {
  const [projectId, setProjectId] = useState(initialFilters.projectId || '');
  const [participantIds, setParticipantIds] = useState(initialFilters.participantIds || []);
  const [meals, setMeals] = useState(initialFilters.meals?.length ? initialFilters.meals : [...MEAL_OPTIONS]);
  const [foodGroupIds, setFoodGroupIds] = useState(
    initialFilters.foodGroupIds?.length ? initialFilters.foodGroupIds : [...DEFAULT_FOOD_GROUP_IDS]
  );
  const [foodIds, setFoodIds] = useState(initialFilters.foodIds || []);
  const [nutrientCodes, setNutrientCodes] = useState(
    initialFilters.nutrientCodes?.length ? initialFilters.nutrientCodes : [...DEFAULT_NUTRIENT_CODES]
  );
  const [mode, setMode] = useState('food_group');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setProjectId(initialFilters.projectId || projects[0]?.id || '');
    setParticipantIds(initialFilters.participantIds || []);
    setMeals(initialFilters.meals?.length ? initialFilters.meals : [...MEAL_OPTIONS]);
    setFoodGroupIds(
      initialFilters.foodGroupIds?.length ? initialFilters.foodGroupIds : [...DEFAULT_FOOD_GROUP_IDS]
    );
    setFoodIds(initialFilters.foodIds || []);
    setNutrientCodes(
      initialFilters.nutrientCodes?.length ? initialFilters.nutrientCodes : [...DEFAULT_NUTRIENT_CODES]
    );
    setError('');
  }, [open, initialFilters, projects]);

  const projectParticipants = useMemo(
    () => participants.filter((p) => !projectId || p.projectId === projectId),
    [participants, projectId]
  );

  const availableFoods = useMemo(() => {
    const groupSet = foodGroupIds.length ? new Set(foodGroupIds) : null;
    return foods.filter((f) => !groupSet || groupSet.has(f.foodGroupId));
  }, [foods, foodGroupIds]);

  const preview = useMemo(() => {
    const { lines, nutrientList } = buildReportLines({
      projects,
      participants,
      recalls,
      entries,
      foods,
      foodGroups,
      nutrients,
      filters: {
        projectId,
        participantIds,
        meals,
        foodGroupIds,
        foodIds,
        nutrientCodes,
      },
    });
    return { lines, nutrientList, count: lines.length };
  }, [
    projects,
    participants,
    recalls,
    entries,
    foods,
    foodGroups,
    nutrients,
    projectId,
    participantIds,
    meals,
    foodGroupIds,
    foodIds,
    nutrientCodes,
  ]);

  const toggleInList = (list, value, setter) => {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const handleExport = () => {
    setError('');
    if (!nutrientCodes.length) {
      setError('Select at least one nutrient.');
      return;
    }
    if (!preview.count) {
      setError('No records match the current configuration.');
      return;
    }
    setBusy(true);
    try {
      const project = projects.find((p) => p.id === projectId);
      const sheets = buildExportSheets({
        mode,
        lines: preview.lines,
        nutrientList: preview.nutrientList,
        meta: {
          exportedAt: new Date().toISOString(),
          projectId,
          projectName: project?.name,
          participantLabels: projectParticipants
            .filter((p) => !participantIds.length || participantIds.includes(p.participantId))
            .map((p) => `${p.name} (${p.participantId})`),
          meals,
          foodGroupLabels: foodGroups
            .filter((g) => foodGroupIds.includes(g.id))
            .map((g) => g.name),
        },
      });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      exportToXLSXMultiSheet(sheets, `custom_nutrition_report_${stamp}.xlsx`);
      onExported?.(preview.count);
      onClose();
    } catch (err) {
      setError(err?.message || 'Export failed');
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>Custom report builder</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Select project, subjects, meals, food groups, foods and nutrients. Only the chosen
          combination is exported to Excel.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Stack spacing={2.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Project</InputLabel>
              <Select
                label="Project"
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setParticipantIds([]);
                }}
              >
                {projects.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel>Report layout</InputLabel>
              <Select label="Report layout" value={mode} onChange={(e) => setMode(e.target.value)}>
                <MenuItem value="nutrient">Nutrient-wise</MenuItem>
                <MenuItem value="food_group">Food group-wise nutrients</MenuItem>
                <MenuItem value="food_item">Food item-wise nutrients</MenuItem>
                <MenuItem value="line">Line-level detail</MenuItem>
                <MenuItem value="all">Combined workbook (all sheets)</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
              <Typography variant="subtitle2">Participants (subjects)</Typography>
              <Stack direction="row" spacing={1}>
                <Button size="small" onClick={() => setParticipantIds(projectParticipants.map((p) => p.participantId))}>
                  Select all
                </Button>
                <Button size="small" onClick={() => setParticipantIds([])}>
                  Clear
                </Button>
              </Stack>
            </Stack>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
              Empty selection = all participants in the project.
            </Typography>
            <FormGroup row sx={{ gap: 0.5, maxHeight: 120, overflow: 'auto' }}>
              {projectParticipants.map((p) => (
                <FormControlLabel
                  key={p.participantId}
                  control={
                    <Checkbox
                      size="small"
                      checked={participantIds.includes(p.participantId)}
                      onChange={() => toggleInList(participantIds, p.participantId, setParticipantIds)}
                    />
                  }
                  label={`${p.name}`}
                />
              ))}
            </FormGroup>
          </Box>

          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2">Meal types</Typography>
              <Stack direction="row" spacing={1}>
                <Button size="small" onClick={() => setMeals([...MEAL_OPTIONS])}>
                  Select all
                </Button>
                <Button size="small" onClick={() => setMeals([])}>
                  Clear
                </Button>
              </Stack>
            </Stack>
            <FormGroup row>
              {MEAL_OPTIONS.map((m) => (
                <FormControlLabel
                  key={m}
                  control={
                    <Checkbox
                      size="small"
                      checked={meals.includes(m)}
                      onChange={() => toggleInList(meals, m, setMeals)}
                    />
                  }
                  label={m === 'Snack' ? 'Snacks' : m}
                />
              ))}
            </FormGroup>
          </Box>

          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2">Food groups</Typography>
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  onClick={() => setFoodGroupIds(foodGroups.map((g) => g.id))}
                >
                  Select all
                </Button>
                <Button size="small" onClick={() => setFoodGroupIds([...DEFAULT_FOOD_GROUP_IDS])}>
                  Common 8
                </Button>
                <Button size="small" onClick={() => setFoodGroupIds([])}>
                  Clear
                </Button>
              </Stack>
            </Stack>
            <FormGroup row sx={{ maxHeight: 140, overflow: 'auto' }}>
              {foodGroups.map((g) => (
                <FormControlLabel
                  key={g.id}
                  control={
                    <Checkbox
                      size="small"
                      checked={foodGroupIds.includes(g.id)}
                      onChange={() => toggleInList(foodGroupIds, g.id, setFoodGroupIds)}
                    />
                  }
                  label={g.name}
                />
              ))}
            </FormGroup>
          </Box>

          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2">Food items (optional)</Typography>
              <Button size="small" onClick={() => setFoodIds([])}>
                Clear
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
              Leave empty to include all foods in the selected groups.
            </Typography>
            <FormControl fullWidth size="small">
              <InputLabel>Food items</InputLabel>
              <Select
                multiple
                label="Food items"
                value={foodIds}
                onChange={(e) => setFoodIds(e.target.value)}
                renderValue={(selected) =>
                  selected.length ? `${selected.length} food(s)` : 'All in selected groups'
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
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2">
                Nutrients ({nutrientCodes.length} of {nutrients.length})
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  onClick={() => setNutrientCodes(nutrients.map((n) => n.code))}
                >
                  Select all
                </Button>
                <Button size="small" onClick={() => setNutrientCodes([...DEFAULT_NUTRIENT_CODES])}>
                  Core set
                </Button>
                <Button size="small" onClick={() => setNutrientCodes([])}>
                  Clear
                </Button>
              </Stack>
            </Stack>
            <FormGroup row sx={{ maxHeight: 160, overflow: 'auto' }}>
              {nutrients.map((n) => (
                <FormControlLabel
                  key={n.code}
                  control={
                    <Checkbox
                      size="small"
                      checked={nutrientCodes.includes(n.code)}
                      onChange={() => toggleInList(nutrientCodes, n.code, setNutrientCodes)}
                    />
                  }
                  label={n.shortName || n.name}
                />
              ))}
            </FormGroup>
          </Box>

          <Divider />

          <Alert severity="info">
            <Typography variant="subtitle2" gutterBottom>
              Preview
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
              <Chip size="small" label={`${preview.count} record(s)`} color="primary" />
              <Chip size="small" label={`${nutrientCodes.length} nutrient(s)`} />
              <Chip size="small" label={`${foodGroupIds.length || 'all'} food group(s)`} />
              <Chip size="small" label={mode.replace('_', ' ')} variant="outlined" />
            </Stack>
            Excel will include only the selected dimensions. Unrelated data is excluded.
          </Alert>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="contained"
          startIcon={<DownloadIcon />}
          onClick={handleExport}
          disabled={busy}
        >
          {busy ? 'Preparing…' : 'Generate Excel report'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
