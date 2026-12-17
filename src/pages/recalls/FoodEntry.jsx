import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  IconButton,
  MenuItem,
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
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import { formatNutrientValue, formatDate } from '../../utils/formatters';
import {
  calculateFoodEntryNutrients,
  calculateRecallSummary,
  stampCalculation,
} from '../../services/calculation';
import { convertMeasureToEdibleGrams, describeConversion } from '../../utils/measures';
import { validateFoodMapping, validateGrams, validateMeasureForFood } from '../../utils/validation';
import {
  QUANTITY_MAX,
  QUANTITY_MIN,
  QUANTITY_UNITS,
  clampQuantityInput,
  findMeasureForUnit,
  quantityToGrams,
} from '../../data/workflowConstants.js';
import DietCalPanel, { ActionTile } from '../../components/common/DietCalPanel';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import FoodFormDialog from '../foods/FoodFormDialog.jsx';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import AddCircleOutlinedIcon from '@mui/icons-material/AddCircleOutlined';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
const PREVIEW_CODES = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'CA', 'FE', 'VITC', 'VITA'];
const MIN_MEALS_REQUIRED = 2;

const emptyDraft = {
  foodId: null,
  measureId: null,
  measureMode: 'grams',
  quantity: 1,
  unitId: 'g',
  grams: '',
  meal: 'Breakfast',
  notes: '',
  dishDescription: '',
  time: '',
  conversionDetail: '',
  recipeId: null,
};

export default function FoodEntry() {
  const { recallId: paramRecallId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { role } = useAuth();
  const {
    projects = [],
    participants = [],
    recalls = [],
    foodEntries = [],
    foods = [],
    nutrients = [],
    foodGroups = [],
    measures = [],
    recipes = [],
    settings = {},
    meta = {},
    createRecall,
    updateRecall,
    createFoodEntry,
    updateFoodEntry,
    deleteFoodEntry,
  } = useData();

  const canEnter = can(role, 'enter_foods') || can(role, 'manage_recalls');
  const canPropose = can(role, 'propose_foods') || can(role, 'manage_foods');
  const mealOrder = settings?.app?.defaultMealOrder || MEALS;
  const evaluationMode = searchParams.get('mode') || '';
  const workflowId = searchParams.get('workflow') || '';
  const isMenuMode = evaluationMode === 'menu' || evaluationMode === 'menu_day';
  const projectRequired = workflowId === 'project_dietary' || workflowId === 'project_composition';
  const isIndividualWorkflow =
    workflowId === 'individual_dietary' ||
    workflowId === 'individual_composition' ||
    (!projectRequired && !searchParams.get('projectId'));

  const [mode, setMode] = useState(paramRecallId ? 'edit' : 'create');
  const [entryStyle, setEntryStyle] = useState(
    evaluationMode === 'fullday' || evaluationMode === 'full_day' ? 'fullday' : 'mealwise'
  );
  const [projectId, setProjectId] = useState(searchParams.get('projectId') || '');
  const [participantId, setParticipantId] = useState(searchParams.get('participantId') || '');
  const [recallId, setRecallId] = useState(paramRecallId || '');
  const [recallDate, setRecallDate] = useState(new Date().toISOString().slice(0, 10));
  const [sequence, setSequence] = useState(1);
  const [menuDescription, setMenuDescription] = useState('');
  const [proposeOpen, setProposeOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [selectedEntryId, setSelectedEntryId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const recall = useMemo(
    () => recalls.find((r) => r.recallId === recallId) || null,
    [recalls, recallId]
  );

  useEffect(() => {
    if (paramRecallId) {
      setMode('edit');
      setRecallId(paramRecallId);
    }
  }, [paramRecallId]);

  useEffect(() => {
    if (recall?.entryStyle) return;
    if (evaluationMode === 'fullday' || evaluationMode === 'full_day') {
      setEntryStyle('fullday');
      setDraft((d) => ({ ...d, meal: 'Full day' }));
    } else if (evaluationMode === 'mealwise' || evaluationMode === '24h_recall') {
      setEntryStyle('mealwise');
      setDraft((d) => ({ ...d, meal: d.meal === 'Full day' ? 'Breakfast' : d.meal || 'Breakfast' }));
    }
  }, [evaluationMode, recall?.entryStyle]);

  useEffect(() => {
    if (!recall) return;
    setProjectId(recall.projectId || '');
    setParticipantId(recall.participantId);
    setRecallDate(recall.date);
    setSequence(recall.sequence || 1);
    setMenuDescription(recall.menuDescription || '');
    if (recall.entryStyle) setEntryStyle(recall.entryStyle);
  }, [recall]);

  const projectParticipants = useMemo(() => {
    if (!projectId) {
      if (isIndividualWorkflow) return participants;
      return participants.filter((p) => !p.projectId);
    }
    return participants.filter((p) => p.projectId === projectId);
  }, [participants, projectId, isIndividualWorkflow]);

  const isFullDay = entryStyle === 'fullday';

  const projectRecalls = useMemo(
    () =>
      recalls.filter(
        (r) =>
          (projectId ? r.projectId === projectId : !r.projectId) &&
          (!participantId || r.participantId === participantId)
      ),
    [recalls, projectId, participantId]
  );

  const entries = useMemo(
    () => foodEntries.filter((e) => e.recallId === recallId),
    [foodEntries, recallId]
  );

  const mealsCovered = useMemo(() => {
    const set = new Set(entries.map((e) => e.meal).filter(Boolean));
    return set;
  }, [entries]);

  const minMealsMet = isFullDay ? entries.length > 0 : mealsCovered.size >= MIN_MEALS_REQUIRED;

  const foodById = useMemo(() => {
    const map = {};
    for (const f of foods) map[f.foodId] = f;
    return map;
  }, [foods]);

  const groupById = useMemo(() => {
    const map = {};
    for (const g of foodGroups) map[g.id] = g;
    return map;
  }, [foodGroups]);

  const nutrientByCode = useMemo(() => {
    const map = {};
    for (const n of nutrients) map[n.code] = n;
    return map;
  }, [nutrients]);

  const selectedFood = draft.foodId ? foodById[draft.foodId] : null;

  const foodMeasures = useMemo(
    () => measures.filter((m) => m.foodId === draft.foodId),
    [measures, draft.foodId]
  );

  const foodOptions = useMemo(() => {
    const base = [...foods]
      .filter((f) => f.status !== 'draft')
      .map((f) => ({ ...f, optionKind: 'food' }));
    // Published recipes usable as reference foods (BRD recipe-as-food)
    const recipeFoods = (recipes || [])
      .filter((r) => r.status === 'published' && r.publishedAsFoodId)
      .map((r) => {
        const linked = foods.find((f) => f.foodId === r.publishedAsFoodId);
        return linked
          ? { ...linked, optionKind: 'recipe_food', recipeId: r.recipeId }
          : null;
      })
      .filter(Boolean);
    const byId = new Map();
    for (const f of [...base, ...recipeFoods]) byId.set(f.foodId, f);
    // Also offer published recipes not yet in food bank as selectable via serving grams
    for (const r of recipes || []) {
      if (r.status !== 'published' || r.publishedAsFoodId) continue;
      byId.set(`recipe:${r.recipeId}`, {
        foodId: `recipe:${r.recipeId}`,
        name: `${r.name} (recipe)`,
        code: r.recipeId,
        aliases: ['recipe'],
        optionKind: 'recipe',
        recipeId: r.recipeId,
        status: 'approved',
        nutrients: {},
      });
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [foods, recipes]);

  const entryCalcs = useMemo(() => {
    const map = {};
    for (const entry of entries) {
      map[entry.entryId] = calculateFoodEntryNutrients(
        entry,
        foodById[entry.foodId],
        nutrients
      );
    }
    return map;
  }, [entries, foodById, nutrients]);

  const recallSummary = useMemo(() => {
    if (!recall) return null;
    const summary = calculateRecallSummary(recall, entries, foods, nutrients, mealOrder);
    return stampCalculation(summary, meta.referenceVersion || settings?.app?.referenceVersion);
  }, [recall, entries, foods, nutrients, mealOrder, meta, settings]);

  const selectedCalc = selectedEntryId ? entryCalcs[selectedEntryId] : null;

  const draftPreview = useMemo(() => {
    if (!selectedFood || !draft.grams) return null;
    return calculateFoodEntryNutrients(
      { foodId: draft.foodId, grams: Number(draft.grams) },
      selectedFood,
      nutrients
    );
  }, [selectedFood, draft.foodId, draft.grams, nutrients]);

  const applyMeasureGrams = (measureId, quantity) => {
    const m = measures.find((x) => x.measureId === measureId);
    if (!m) return;
    const result = convertMeasureToEdibleGrams(m, quantity);
    if (!result.ok) return;
    setDraft((d) => ({
      ...d,
      measureId,
      grams: String(result.edibleGrams),
      conversionDetail: describeConversion(result),
    }));
  };

  const activeConversion = useMemo(() => {
    if (draft.measureMode !== 'household' || !draft.measureId) return null;
    const m = measures.find((x) => x.measureId === draft.measureId);
    if (!m) return null;
    return convertMeasureToEdibleGrams(m, draft.quantity);
  }, [draft.measureMode, draft.measureId, draft.quantity, measures]);

  const resetDraft = (meal) => {
    setDraft({ ...emptyDraft, meal: meal || draft.meal || 'Breakfast' });
    setEditingEntryId(null);
  };

  const ensureRecall = async () => {
    const recallPatch = {
      projectId: projectId || null,
      participantId,
      date: recallDate,
      sequence: Number(sequence) || 1,
      menuDescription: menuDescription?.trim() || '',
      evaluationPurpose: isMenuMode ? 'menu' : 'individual',
      evaluationMode: isMenuMode ? 'menu_day' : evaluationMode || (isFullDay ? 'full_day' : '24h_recall'),
      entryStyle,
      wipStatus: 'in_progress',
    };

    if (mode === 'edit' && recallId && recall) {
      const res = await updateRecall(recallId, recallPatch);
      if (res.error) throw new Error(res.error.message);
      return recallId;
    }

    if (projectRequired && !projectId) {
      throw new Error('Select a project for this project evaluation');
    }
    if (!participantId) {
      throw new Error('Select a participant before adding foods');
    }
    const res = await createRecall({
      ...recallPatch,
      status: 'draft',
      wipStatus: 'draft',
    });
    if (res.error) throw new Error(res.error.message);
    const id = res.data.recallId;
    setRecallId(id);
    setMode('edit');
    navigate(`/recalls/${id}/entry`, { replace: true });
    return id;
  };

  const applyQuantityUnit = (quantity, unitId, foodId) => {
    const clamped = clampQuantityInput(quantity);
    const measure = findMeasureForUnit(measures, foodId, unitId);
    const grams = quantityToGrams(clamped, unitId, measure);
    const unitLabel = QUANTITY_UNITS.find((u) => u.id === unitId)?.label || unitId;
    setDraft((d) => ({
      ...d,
      quantity: clamped,
      unitId,
      measureId: measure?.measureId || d.measureId,
      grams: grams != null ? String(grams) : d.grams,
      conversionDetail:
        grams != null && unitId !== 'g'
          ? `${clamped} ${unitLabel} → ${grams} g edible`
          : d.conversionDetail,
    }));
  };

  const handleAddOrUpdate = async () => {
    if (!canEnter) {
      enqueueSnackbar('You do not have permission to enter foods', { variant: 'error' });
      return;
    }
    const isRecipePlaceholder = String(draft.foodId || '').startsWith('recipe:');
    if (!isRecipePlaceholder) {
      const foodCheck = validateFoodMapping(draft.foodId, foods);
      if (!foodCheck.ok) {
        enqueueSnackbar(foodCheck.error, { variant: 'error' });
        return;
      }
    } else {
      enqueueSnackbar(
        'This recipe is not yet published as a reference food — enter grams as a temporary placeholder or publish the recipe first.',
        { variant: 'warning' }
      );
    }
    if (draft.measureMode === 'household') {
      const measureCheck = validateMeasureForFood(draft.measureId, draft.foodId, measures);
      if (!measureCheck.ok) {
        enqueueSnackbar(measureCheck.error, { variant: 'error' });
        return;
      }
    }
    const qty = Number(draft.quantity);
    if (!Number.isFinite(qty) || qty < QUANTITY_MIN || qty > QUANTITY_MAX) {
      enqueueSnackbar(`Quantity must be a number from ${QUANTITY_MIN} to ${QUANTITY_MAX}`, {
        variant: 'error',
      });
      return;
    }
    const gramsCheck = validateGrams(draft.grams);
    if (!gramsCheck.ok) {
      enqueueSnackbar(gramsCheck.error, { variant: 'error' });
      return;
    }
    const grams = gramsCheck.grams;
    if (isRecipePlaceholder) {
      enqueueSnackbar('Cannot save unpublished recipe placeholder — publish recipe or pick a food.', {
        variant: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const id = await ensureRecall();
      const payload = {
        recallId: id,
        foodId: draft.foodId,
        grams,
        quantity: Number(draft.quantity) || grams,
        unitId: draft.measureMode === 'household' ? draft.unitId || 'household' : draft.unitId || 'g',
        measureId: draft.measureMode === 'household' ? draft.measureId : null,
        meal: isFullDay ? 'Full day' : draft.meal,
        notes: draft.notes?.trim() || null,
        dishDescription: draft.dishDescription?.trim() || null,
        recipeId: draft.recipeId || null,
        status: 'draft',
        conversionNote:
          draft.measureMode === 'household' && activeConversion?.ok
            ? describeConversion(activeConversion)
            : draft.conversionDetail || null,
      };

      let res;
      if (editingEntryId) {
        res = await updateFoodEntry(editingEntryId, payload);
      } else {
        res = await createFoodEntry(payload);
      }

      if (res.error) {
        enqueueSnackbar(res.error.message || 'Save failed', { variant: 'error' });
      } else {
        enqueueSnackbar(editingEntryId ? 'Entry updated' : 'Added to list', { variant: 'success' });
        resetDraft(draft.meal);
        setSelectedEntryId(res.data.entryId);
      }
    } catch (err) {
      enqueueSnackbar(err.message || 'Save failed', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (entry) => {
    const hasMeasure = Boolean(entry.measureId);
    const measure = hasMeasure
      ? measures.find((m) => m.measureId === entry.measureId)
      : null;
    const conversion = measure ? convertMeasureToEdibleGrams(measure, 1) : null;
    setEditingEntryId(entry.entryId);
    setSelectedEntryId(entry.entryId);
    setDraft({
      foodId: entry.foodId,
      measureId: entry.measureId || null,
      measureMode: hasMeasure ? 'household' : 'grams',
      quantity: entry.quantity ?? 1,
      unitId: entry.unitId || 'g',
      grams: String(entry.grams ?? ''),
      meal: entry.meal || 'Breakfast',
      notes: entry.notes || '',
      dishDescription: entry.dishDescription || '',
      time: '',
      recipeId: entry.recipeId || null,
      conversionDetail:
        entry.conversionNote ||
        (conversion?.ok ? describeConversion(conversion) : ''),
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await deleteFoodEntry(deleteTarget.entryId);
      if (res.error) {
        enqueueSnackbar(res.error.message || 'Delete failed', { variant: 'error' });
      } else {
        enqueueSnackbar('Entry deleted', { variant: 'success' });
        if (selectedEntryId === deleteTarget.entryId) setSelectedEntryId(null);
        if (editingEntryId === deleteTarget.entryId) resetDraft();
        setDeleteTarget(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleMarkComplete = async () => {
    if (!recallId) return;
    if (!minMealsMet) {
      enqueueSnackbar(
        isFullDay
          ? 'Add at least one food before completing a full-day record.'
          : `At least ${MIN_MEALS_REQUIRED} distinct meals are required before completing (currently ${mealsCovered.size}).`,
        { variant: 'warning' }
      );
      return;
    }
    if (isMenuMode && !menuDescription.trim()) {
      enqueueSnackbar('Add a menu / dish description before completing a menu evaluation.', {
        variant: 'warning',
      });
      return;
    }
    setSaving(true);
    try {
      const res = await updateRecall(recallId, {
        status: 'complete',
        wipStatus: 'complete',
        reviewStatus: 'pending',
        menuDescription: menuDescription?.trim() || '',
      });
      if (res.error) {
        enqueueSnackbar(res.error.message || 'Update failed', { variant: 'error' });
      } else {
        enqueueSnackbar('Recall marked complete', { variant: 'success' });
      }
    } finally {
      setSaving(false);
    }
  };

  const renderNutrientRows = (calc) => {
    if (!calc) {
      return (
        <Typography variant="body2" color="text.secondary">
          Select or add a food entry to preview nutrients.
        </Typography>
      );
    }
    return (
      <Stack spacing={0.75}>
        {PREVIEW_CODES.map((code) => {
          const n = nutrientByCode[code];
          const missing = calc.missingNutrientCodes?.includes(code);
          const value = calc.contributions?.[code] ?? calc.totals?.[code];
          return (
            <Stack key={code} direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
              <Typography variant="body2">{n?.shortName || code}</Typography>
              <Typography variant="body2" fontWeight={600} color={missing ? 'warning.main' : 'text.primary'}>
                {formatNutrientValue(missing ? null : value, {
                  unitShort: n?.unitShort,
                  missing,
                  decimals: code === 'ENERC' ? 0 : 1,
                })}
              </Typography>
            </Stack>
          );
        })}
        {calc.incomplete && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            Incomplete: {calc.missingNutrientCodes?.length || 0} nutrient(s) missing — not treated as zero.
          </Alert>
        )}
      </Stack>
    );
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <DietCalPanel
        title="Add / Edit Food Intake"
        sx={{ mb: 2 }}
        showBack
        backFallback="/evaluation"
        actions={
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            useFlexGap
            className="gi-panel-actions"
            sx={{ width: { xs: '100%', sm: 'auto' }, flexWrap: 'wrap' }}
          >
            {recallId && (
              <Button
                size="small"
                onClick={() => navigate(`/recalls/${recallId}`)}
                sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.5)', width: { xs: '100%', sm: 'auto' } }}
              >
                View detail
              </Button>
            )}
            {recallId && canEnter && (
              <Button
                size="small"
                startIcon={<SaveIcon />}
                disabled={saving || entries.length === 0 || !minMealsMet}
                onClick={handleMarkComplete}
                sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.5)', width: { xs: '100%', sm: 'auto' } }}
                title={!minMealsMet ? (isFullDay ? 'Add at least one food' : 'Need at least 2 distinct meals') : undefined}
              >
                Mark complete
              </Button>
            )}
          </Stack>
        }
      >
        <Box sx={{ mb: 2, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <Typography variant="subtitle2" gutterBottom>
            Recording detail
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            value={entryStyle}
            onChange={(_, value) => value && setEntryStyle(value)}
            sx={{ flexWrap: 'wrap' }}
          >
            <ToggleButton value="mealwise">Meal-wise entry</ToggleButton>
            <ToggleButton value="fullday">Full-day food entry</ToggleButton>
          </ToggleButtonGroup>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75, width: '100%' }}>
            {isFullDay
              ? 'Enter the entire day’s foods as one list (no meal split).'
              : 'Capture the meal/eating occasion with each food. At least two meals are required before completion.'}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 2,
            mb: 2,
          }}
        >
          <Box>
            <Typography className={projectRequired ? 'dc-required' : undefined} variant="subtitle2" gutterBottom>
              Project Name
            </Typography>
            <FormControl size="small" fullWidth>
              <Select
                displayEmpty
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setParticipantId('');
                  if (mode === 'create') setRecallId('');
                }}
              >
                <MenuItem value="">
                  {projectRequired ? 'Select project' : 'None'}
                </MenuItem>
                {projects.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <Box>
            <Typography className="dc-required" variant="subtitle2" gutterBottom>
              Participant
            </Typography>
            <FormControl size="small" fullWidth>
              <Select
                displayEmpty
                value={participantId}
                onChange={(e) => {
                  setParticipantId(e.target.value);
                  if (mode === 'create') setRecallId('');
                }}
              >
                <MenuItem value="" disabled>
                  Select participant
                </MenuItem>
                {projectParticipants.map((p) => (
                  <MenuItem key={p.participantId} value={p.participantId}>
                    {p.name}
                    {!projectId && p.projectId
                      ? ` · ${projects.find((proj) => proj.id === p.projectId)?.name || p.projectId}`
                      : ''}
                  </MenuItem>
                ))}
                {projectParticipants.length === 0 && (
                  <MenuItem value="" disabled>
                    No participants available. Register one first.
                  </MenuItem>
                )}
              </Select>
            </FormControl>
          </Box>
        </Box>

        <Box className="dc-or-split" sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, alignItems: 'flex-start' }}>
            <ActionTile
              label="Create a new 24-hour recall"
              active={mode === 'create'}
              icon={<CheckCircleOutlinedIcon sx={{ fontSize: 28, color: 'success.main' }} />}
              onClick={() => {
                setMode('create');
                setRecallId('');
                resetDraft();
              }}
            />
            <Box sx={{ width: '100%' }}>
              <Typography variant="subtitle2" gutterBottom>
                Recall date / day number
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField
                  size="small"
                  type="date"
                  slotProps={{ inputLabel: { shrink: true } }}
                  value={recallDate}
                  onChange={(e) => setRecallDate(e.target.value)}
                  fullWidth
                />
                <TextField
                  size="small"
                  type="number"
                  label="Day #"
                  sx={{ width: { xs: '100%', sm: 90 }, minWidth: { xs: 0, sm: 90 } }}
                  value={sequence}
                  onChange={(e) => setSequence(e.target.value)}
                  slotProps={{ htmlInput: { min: 1, step: 1 } }}
                />
              </Stack>
            </Box>
          </Box>

          <Box className="dc-or-badge">OR</Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, alignItems: 'flex-start' }}>
            <ActionTile
              label="Edit existing recall"
              active={mode === 'edit'}
              icon={<EditNoteOutlinedIcon sx={{ fontSize: 28 }} />}
              onClick={() => setMode('edit')}
            />
            <Box sx={{ width: '100%' }}>
              <Typography variant="subtitle2" gutterBottom>
                Select recall to edit
              </Typography>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{ minWidth: 0, width: '100%', alignItems: 'stretch' }}
              >
                <FormControl size="small" fullWidth disabled={mode !== 'edit'} sx={{ minWidth: 0, flex: 1 }}>
                  <Select
                    displayEmpty
                    value={recallId}
                    onChange={(e) => {
                      setRecallId(e.target.value);
                      navigate(`/recalls/${e.target.value}/entry`, { replace: true });
                    }}
                  >
                    <MenuItem value="" disabled>
                      Select recall
                    </MenuItem>
                    {projectRecalls.map((r) => (
                      <MenuItem key={r.recallId} value={r.recallId}>
                        {r.recallId} · {formatDate(r.date)} · {r.status}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  color="error"
                  disabled={!recallId || mode !== 'edit'}
                  onClick={() => recallId && navigate(`/recalls/${recallId}`)}
                  sx={{ whiteSpace: 'nowrap', width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}
                >
                  Open Record
                </Button>
              </Stack>
            </Box>
          </Box>
        </Box>

        <Divider sx={{ my: 2 }} />

        {(isMenuMode || menuDescription) && (
          <TextField
            fullWidth
            size="small"
            label="Menu / meal day description"
            placeholder="Describe the menu or institutional meal being evaluated"
            value={menuDescription}
            onChange={(e) => setMenuDescription(e.target.value)}
            sx={{ mb: 2 }}
            multiline
            minRows={2}
          />
        )}

        {recallId && (
          <Alert
            severity={minMealsMet ? 'success' : 'warning'}
            sx={{ mb: 2 }}
          >
            {isFullDay
              ? `Full-day record: ${entries.length} food item${entries.length === 1 ? '' : 's'} entered.`
              : `Meal coverage: ${mealsCovered.size} of ${MIN_MEALS_REQUIRED}+ required distinct meals${
                  mealsCovered.size ? ` (${[...mealsCovered].join(', ')})` : ''
                }.${!minMealsMet ? ' Complete at least two meals before marking the recall complete.' : ''}`}
          </Alert>
        )}

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.2fr 1fr' },
            gap: 2,
            mb: 1,
          }}
        >
          <Box>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ mb: 1.5, alignItems: { xs: 'stretch', sm: 'flex-end' } }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Reference food
                </Typography>
                <Autocomplete
                  options={foodOptions}
                  value={selectedFood || null}
                  onChange={(_, value) => {
                    setDraft((d) => ({
                      ...d,
                      foodId: value?.foodId || null,
                      recipeId: value?.recipeId || null,
                      measureId: null,
                      measureMode: 'grams',
                      quantity: 1,
                      unitId: 'g',
                      grams: '',
                      conversionDetail: '',
                    }));
                  }}
                  getOptionLabel={(opt) =>
                    `${opt.name}${opt.code ? ` (${opt.code})` : ''}${
                      opt.optionKind === 'recipe' || opt.optionKind === 'recipe_food' ? ' · recipe' : ''
                    }${
                      (opt.aliases || []).length ? ` · ${(opt.aliases || []).slice(0, 2).join(', ')}` : ''
                    }`
                  }
                  filterOptions={(options, { inputValue }) => {
                    const q = inputValue.trim().toLowerCase();
                    if (!q) return options;
                    return options.filter((f) =>
                      [f.name, f.code, ...(f.aliases || [])].join(' ').toLowerCase().includes(q)
                    );
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="Search Food ID, name, local name or alias…"
                    />
                  )}
                  disabled={!canEnter}
                />
              </Box>
              {canPropose && (
                <Button
                  variant="outlined"
                  onClick={() => setProposeOpen(true)}
                  sx={{ width: { xs: '100%', sm: 'auto' }, whiteSpace: 'nowrap' }}
                >
                  Propose new food
                </Button>
              )}
            </Stack>

            {!isFullDay && (
              <Box sx={{ mb: 1.5 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Meal / eating occasion
                </Typography>
                <FormControl size="small" fullWidth>
                  <Select
                    value={draft.meal}
                    onChange={(e) => setDraft((d) => ({ ...d, meal: e.target.value }))}
                  >
                    {mealOrder.map((m) => (
                      <MenuItem key={m} value={m}>
                        {m}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            )}

            <Box sx={{ mb: 1.5 }}>
              <Typography variant="subtitle2" gutterBottom>
                Quantity entry
              </Typography>
              <ToggleButtonGroup
                exclusive
                size="small"
                color="primary"
                value={draft.measureMode}
                onChange={(_, value) => {
                  if (!value) return;
                  setDraft((d) => ({
                    ...d,
                    measureMode: value,
                    measureId: value === 'household' ? d.measureId : null,
                    unitId: value === 'grams' ? d.unitId || 'g' : d.unitId,
                    conversionDetail: '',
                  }));
                }}
                sx={{ flexWrap: 'wrap', mb: 1.25 }}
              >
                <ToggleButton value="grams">Quantity + unit</ToggleButton>
                <ToggleButton value="household" disabled={!draft.foodId || foodMeasures.length === 0}>
                  Food-specific household measure
                </ToggleButton>
              </ToggleButtonGroup>

              {draft.measureMode === 'grams' ? (
                <Stack
                  className="gi-toolbar"
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.5}
                  sx={{ alignItems: { xs: 'stretch', sm: 'flex-start' } }}
                >
                  <TextField
                    size="small"
                    type="number"
                    required
                    label="Quantity"
                    value={draft.quantity}
                    onChange={(e) => applyQuantityUnit(e.target.value, draft.unitId, draft.foodId)}
                    slotProps={{ htmlInput: { min: QUANTITY_MIN, max: QUANTITY_MAX, step: 0.1 } }}
                    helperText={`${QUANTITY_MIN} to ${QUANTITY_MAX}`}
                    sx={{
                      width: { xs: '100%', sm: 'auto' },
                      minWidth: { xs: 0, sm: 120 },
                      maxWidth: { sm: 160 },
                    }}
                  />
                  <FormControl
                    size="small"
                    required
                    sx={{ minWidth: { xs: 0, sm: 220 }, width: { xs: '100%', sm: 'auto' } }}
                  >
                    <Select
                      value={
                        QUANTITY_UNITS.some((u) => u.id === draft.unitId)
                          ? draft.unitId
                          : draft.unitId === 'piece'
                            ? 'piece_medium'
                            : 'g'
                      }
                      onChange={(e) => applyQuantityUnit(draft.quantity, e.target.value, draft.foodId)}
                      displayEmpty
                    >
                      {QUANTITY_UNITS.map((u) => (
                        <MenuItem key={u.id} value={u.id}>
                          {u.label}
                        </MenuItem>
                      ))}
                    </Select>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                      Unit (no “Others” option)
                    </Typography>
                  </FormControl>
                </Stack>
              ) : (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <FormControl size="small" fullWidth required>
                    <Select
                      displayEmpty
                      value={draft.measureId || ''}
                      onChange={(e) => applyMeasureGrams(e.target.value, draft.quantity)}
                    >
                      <MenuItem value="" disabled>
                        Select household measure for this food
                      </MenuItem>
                      {foodMeasures.map((m) => (
                        <MenuItem key={m.measureId} value={m.measureId}>
                          {m.name}
                          {m.sizeVariation ? ` · ${m.sizeVariation}` : ''} ({m.edibleGrams} g)
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    size="small"
                    type="number"
                    required
                    label="Quantity"
                    sx={{ width: { xs: '100%', sm: 140 }, minWidth: { xs: 0, sm: 140 } }}
                    value={draft.quantity}
                    onChange={(e) => {
                      const quantity = clampQuantityInput(e.target.value);
                      setDraft((d) => ({ ...d, quantity }));
                      if (draft.measureId) applyMeasureGrams(draft.measureId, quantity);
                    }}
                    slotProps={{ htmlInput: { min: QUANTITY_MIN, max: QUANTITY_MAX, step: 0.1 } }}
                    helperText={`${QUANTITY_MIN} to ${QUANTITY_MAX}`}
                  />
                </Stack>
              )}
            </Box>

            <Box
              sx={{
                mb: 1.5,
                px: 1.5,
                py: 1.25,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.default',
              }}
            >
              <Typography variant="caption" color="text.secondary" display="block">
                Edible grams (calculated)
              </Typography>
              <Typography variant="body1" fontWeight={700} color="primary.dark">
                {draft.grams !== '' && draft.grams != null ? `${draft.grams} g` : '—'}
              </Typography>
              {(activeConversion?.ok && draft.measureMode === 'household') ||
              (draft.conversionDetail && draft.measureMode === 'grams' && draft.unitId !== 'g') ? (
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  {draft.measureMode === 'household' && activeConversion?.ok
                    ? describeConversion(activeConversion)
                    : draft.conversionDetail}
                </Typography>
              ) : null}
            </Box>

            <TextField
              size="small"
              fullWidth
              label="Dish / menu description (optional)"
              placeholder="e.g. Aloo sabzi with chapati"
              value={draft.dishDescription}
              onChange={(e) => setDraft((d) => ({ ...d, dishDescription: e.target.value }))}
              sx={{ mb: 1.5 }}
            />
            <TextField
              size="small"
              fullWidth
              label="Notes (optional)"
              value={draft.notes}
              onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              sx={{ mb: 1.5 }}
            />

            {draftPreview?.incomplete && (
              <Alert severity="warning" variant="outlined" sx={{ mb: 1.5 }}>
                Incomplete nutrient data — missing:{' '}
                {(draftPreview.missingNutrientCodes || []).slice(0, 8).join(', ')}
                {(draftPreview.missingNutrientCodes || []).length > 8 ? '…' : ''}
              </Alert>
            )}

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              useFlexGap
              sx={{ alignItems: { xs: 'stretch', sm: 'center' }, flexWrap: 'wrap' }}
            >
              <Button
                variant="contained"
                startIcon={<AddCircleOutlinedIcon />}
                onClick={handleAddOrUpdate}
                disabled={saving || !canEnter}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {editingEntryId ? 'Update entry' : 'Add to List'}
              </Button>
              {editingEntryId && (
                <Button
                  onClick={() => resetDraft()}
                  disabled={saving}
                  sx={{ width: { xs: '100%', sm: 'auto' } }}
                >
                  Cancel edit
                </Button>
              )}
              <Typography variant="body2" color="primary.dark" fontWeight={700}>
                Total Food Items: {entries.length}
              </Typography>
            </Stack>
          </Box>

          <Box
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
              p: 1.5,
              bgcolor: '#fff',
              minWidth: 0,
            }}
          >
            <Typography variant="subtitle1" fontWeight={700} color="primary.dark" gutterBottom>
              Nutrient preview
            </Typography>
            {draftPreview
              ? renderNutrientRows(draftPreview)
              : selectedCalc
                ? renderNutrientRows(selectedCalc)
                : renderNutrientRows(
                    recallSummary
                      ? {
                          contributions: recallSummary.totals,
                          missingNutrientCodes: recallSummary.missingNutrientCodes,
                          incomplete: recallSummary.incomplete,
                        }
                      : null
                  )}
          </Box>
        </Box>
      </DietCalPanel>

      <DietCalPanel title="Food items list" sx={{ mb: 2 }}>
        <TableContainer className="table-scroll">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Food</TableCell>
                <TableCell>Dish / menu</TableCell>
                <TableCell>{isFullDay ? 'Day' : 'Meal'}</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell align="right">Edible g</TableCell>
                <TableCell>Food group</TableCell>
                <TableCell>Validation</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9}>
                    <Typography color="text.secondary" align="center" py={3}>
                      No food items yet. Map a reference food, enter quantity + unit, then add to the list.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {entries.map((entry) => {
                const food = foodById[entry.foodId];
                const calc = entryCalcs[entry.entryId];
                const incomplete = calc?.incomplete;
                const unitLabel =
                  QUANTITY_UNITS.find((u) => u.id === entry.unitId)?.label ||
                  entry.unitId ||
                  (entry.measureId ? 'household' : 'g');
                return (
                  <TableRow
                    key={entry.entryId}
                    hover
                    selected={selectedEntryId === entry.entryId}
                    onClick={() => setSelectedEntryId(entry.entryId)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>{food?.name || entry.foodId}</TableCell>
                    <TableCell sx={{ maxWidth: 140 }}>
                      <Typography variant="body2" noWrap>
                        {entry.dishDescription || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>{isFullDay ? 'Full day' : entry.meal}</TableCell>
                    <TableCell align="right">{entry.quantity ?? '—'}</TableCell>
                    <TableCell>{unitLabel}</TableCell>
                    <TableCell align="right">{entry.grams}</TableCell>
                    <TableCell>
                      {groupById[food?.foodGroupId]?.name || food?.foodGroupId || '—'}
                    </TableCell>
                    <TableCell>
                      {incomplete ? (
                        <Chip size="small" color="warning" label="Incomplete nutrients" />
                      ) : (
                        <Chip size="small" color="success" variant="outlined" label="OK" />
                      )}
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <IconButton size="small" aria-label="Edit" onClick={() => startEdit(entry)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        aria-label="Delete"
                        onClick={() => setDeleteTarget(entry)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </DietCalPanel>

      {recallSummary?.incomplete && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Recall has missing nutrient values across{' '}
          {recallSummary.missingNutrientCodes?.length || 0} codes. Incomplete totals are flagged
          and missing values are never treated as zero.
        </Alert>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete food entry?"
        message={`Remove “${foodById[deleteTarget?.foodId]?.name || deleteTarget?.foodId || ''}” from this recall?`}
        confirmLabel="Delete"
        confirmColor="error"
        loading={saving}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <FoodFormDialog
        open={proposeOpen}
        onClose={() => setProposeOpen(false)}
        onSaved={() => setProposeOpen(false)}
      />
    </Box>
  );
}
