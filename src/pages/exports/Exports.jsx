import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import {
  exportToCSV,
  exportToJSON,
  exportToXLSX,
  exportToXLSXMultiSheet,
} from '../../services/importExport.js';
import {
  calculateFoodEntryNutrients,
  calculateFoodGroupGrams,
  calculateMealSummary,
  calculateParticipantTotals,
  calculateRecallSummary,
} from '../../services/calculation.js';
import { can } from '../../utils/permissions.js';
import { SOURCE_VERSION } from '../../data/seedData.js';
import { EXPORT_CLASSES } from '../../data/workflowConstants.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import AnalysisTabs, { buildAnalysisQuery } from '../analysis/AnalysisTabs.jsx';

const ADEQUACY_CODES = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FE', 'CA', 'VITC', 'VITA'];
const DEFAULT_MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

/** Class A — original inputs */
const ORIGINAL_INPUT_DATASETS = [
  { value: 'projects', label: 'Projects' },
  { value: 'participants', label: 'Participants' },
  { value: 'recalls', label: 'Recalls' },
  { value: 'foodEntries', label: 'Food entries (names, quantities, units, mappings)' },
  { value: 'foodLists', label: 'Food lists' },
  { value: 'recipes', label: 'Recipes / ingredients' },
  { value: 'baskets', label: 'Food baskets' },
];

/** Class B — analysed results including reports/adequacy */
const ANALYSED_RESULT_DATASETS = [
  { value: 'foodWiseNutrients', label: 'Food-wise nutrient contributions' },
  { value: 'mealNutrientSummaries', label: 'Meal-wise nutrient summaries' },
  { value: 'nutrientSummaries', label: 'Recall-day nutrient summaries' },
  { value: 'participantSummaries', label: 'Participant-wise nutrient summaries' },
  { value: 'foodGroupSummaries', label: 'Food-group gram totals (recall-day)' },
  { value: 'adequacyResults', label: 'Adequacy reports (% / shortfall vs recommendations)' },
  { value: 'calculationHistory', label: 'Stored calculation snapshots' },
  { value: 'recipes', label: 'Recipe composition results' },
  { value: 'baskets', label: 'Basket composition results' },
  { value: 'foodLists', label: 'Food-list nutrient scores' },
  { value: 'auditLogs', label: 'Calculation / audit trail' },
];

const REFERENCE_PACK_DATASETS = [
  { value: 'foods', label: 'Reference foods' },
  { value: 'nutrients', label: 'Nutrients (dictionary)' },
  { value: 'foodGroups', label: 'Food groups' },
  { value: 'measures', label: 'Household measures' },
];

const COMBINED_PACK_LABEL = {
  value: 'combinedPack',
  label: 'Joinable pack (inputs + nutrients + food groups + adequacy)',
};

const DEFAULT_DATASET_BY_CLASS = {
  original_inputs: 'foodEntries',
  analysed_results: 'adequacyResults',
  combined: 'combinedPack',
  reference_pack: 'foods',
};

function flattenNutrientTotals(base, totals = {}, missing = []) {
  const row = { ...base };
  for (const [code, value] of Object.entries(totals || {})) {
    row[`nutrient_${code}`] = value;
  }
  row.missingNutrientCodes = (missing || []).join('|');
  row.incompleteFlag = (missing || []).length > 0 ? 'Y' : 'N';
  return row;
}

function buildAdequacyExportRows({
  scopeType,
  scopeIds,
  observedMap,
  incompleteByCode,
  rdaProfileKey,
  rdaMeta,
  rdaValues,
  nutrientMeta,
  extra = {},
}) {
  return ADEQUACY_CODES.map((code) => {
    const observed = observedMap?.[code];
    const recommended = rdaValues?.[code];
    const meta = nutrientMeta[code];
    const percent =
      recommended != null &&
      Number(recommended) > 0 &&
      observed != null &&
      Number.isFinite(Number(observed))
        ? Math.round((Number(observed) / Number(recommended)) * 1000) / 10
        : null;
    const shortfall =
      recommended != null && observed != null && Number.isFinite(Number(observed))
        ? Math.round((Number(recommended) - Number(observed)) * 10) / 10
        : null;
    return {
      scopeType,
      ...scopeIds,
      ...extra,
      nutrientCode: code,
      nutrientName: meta?.shortName || meta?.name || code,
      unit: meta?.unitShort || '',
      observed,
      recommended: recommended ?? null,
      percentAdequacy: percent,
      shortfall,
      incompleteFlag: incompleteByCode?.[code] ? 'Y' : 'N',
      recommendationProfile: rdaProfileKey,
      recommendationSource: rdaMeta?.source || null,
      recommendationLabel: rdaMeta?.label || rdaProfileKey,
    };
  });
}

export default function Exports() {
  const [searchParams] = useSearchParams();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  useData();

  const initialClass = searchParams.get('class') || 'analysed_results';
  const initialDataset =
    searchParams.get('dataset') || DEFAULT_DATASET_BY_CLASS[initialClass] || 'adequacyResults';

  const [exportClass, setExportClass] = useState(
    EXPORT_CLASSES.some((c) => c.id === initialClass) ? initialClass : 'analysed_results'
  );
  const [dataset, setDataset] = useState(initialDataset);
  const [format, setFormat] = useState('csv');
  const [projectId, setProjectId] = useState(searchParams.get('projectId') || '');
  const [rdaProfile, setRdaProfile] = useState(searchParams.get('rdaProfile') || 'adultFemale');
  const participantFilter = searchParams.get('participantId') || '';
  const recallFilter = searchParams.get('recallId') || '';
  const mealFilter = searchParams.get('meal') || '';
  const fromAnalysis = searchParams.get('from') === 'analysis';
  const [projects, setProjects] = useState([]);
  const [includeMetadata, setIncludeMetadata] = useState('yes');
  const [busy, setBusy] = useState(false);

  const filterParams = useMemo(
    () =>
      buildAnalysisQuery({
        projectId,
        participantId: participantFilter || 'all',
        recallId: recallFilter || 'all',
        meal: mealFilter || 'all',
      }),
    [projectId, participantFilter, recallFilter, mealFilter]
  );

  useEffect(() => {
    const nextProject = searchParams.get('projectId') || '';
    if (nextProject !== projectId) setProjectId(nextProject);
    const nextClass = searchParams.get('class');
    if (nextClass && EXPORT_CLASSES.some((c) => c.id === nextClass) && nextClass !== exportClass) {
      setExportClass(nextClass);
    }
    const nextDataset = searchParams.get('dataset');
    if (nextDataset && nextDataset !== dataset) setDataset(nextDataset);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync inbound Analysis query only
  }, [searchParams]);

  const DATASETS =
    exportClass === 'reference_pack'
      ? REFERENCE_PACK_DATASETS
      : exportClass === 'analysed_results'
        ? ANALYSED_RESULT_DATASETS
        : exportClass === 'combined'
          ? [COMBINED_PACK_LABEL]
          : ORIGINAL_INPUT_DATASETS;

  const canExport = can(role, 'export_data');

  const loadProjects = useCallback(async () => {
    const res = await api.getProjects();
    if (!res.error) setProjects(res.data || []);
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    const allowed =
      exportClass === 'reference_pack'
        ? REFERENCE_PACK_DATASETS
        : exportClass === 'analysed_results'
          ? ANALYSED_RESULT_DATASETS
          : exportClass === 'combined'
            ? [COMBINED_PACK_LABEL]
            : ORIGINAL_INPUT_DATASETS;
    if (!allowed.some((d) => d.value === dataset)) {
      setDataset(DEFAULT_DATASET_BY_CLASS[exportClass] || allowed[0]?.value);
    }
  }, [exportClass, dataset]);

  const loadAnalysisContext = async () => {
    const [recallRes, entryRes, foodRes, nutrientRes, groupRes, participantRes, settingsRes] =
      await Promise.all([
        api.getRecalls(projectId ? { projectId } : undefined),
        api.getFoodEntries(),
        api.getFoods(),
        api.getNutrients(),
        api.getFoodGroups(),
        api.getParticipants(projectId ? { projectId } : undefined),
        api.getSettings(),
      ]);
    let recalls = recallRes.error ? [] : recallRes.data || [];
    if (participantFilter) recalls = recalls.filter((r) => r.participantId === participantFilter);
    if (recallFilter) recalls = recalls.filter((r) => r.recallId === recallFilter);
    return {
      recalls,
      entries: entryRes.data || [],
      foods: foodRes.data || [],
      nutrients: nutrientRes.data || [],
      foodGroups: groupRes.data || [],
      participants: participantRes.error ? [] : participantRes.data || [],
      settings: settingsRes.data || null,
    };
  };

  const resolveRda = (settings, profileKey, participant) => {
    const profiles = settings?.dietaryRecommendations?.profiles || {};
    const key = participant?.rdaProfileKey || profileKey || 'adultFemale';
    const meta = profiles[key] || null;
    const values =
      meta?.values || settings?.dietaryRecommendations?.[key] || profiles.adultFemale?.values || {};
    return { key, meta, values };
  };

  const fetchFoodEntries = async () => {
    const res = await api.getFoodEntries();
    let rows = res.data || [];
    if (projectId) {
      const recalls = await api.getRecalls({ projectId });
      const ids = new Set((recalls.data || []).map((r) => r.recallId));
      rows = rows.filter((e) => ids.has(e.recallId));
    }
    if (recallFilter) rows = rows.filter((e) => e.recallId === recallFilter);
    if (mealFilter) rows = rows.filter((e) => e.meal === mealFilter);
    if (participantFilter) {
      const recalls = await api.getRecalls({ participantId: participantFilter });
      const ids = new Set((recalls.data || []).map((r) => r.recallId));
      rows = rows.filter((e) => ids.has(e.recallId));
    }
    return rows;
  };

  const buildAnalysedTables = async () => {
    const ctx = await loadAnalysisContext();
    const foodById = Object.fromEntries(ctx.foods.map((f) => [f.foodId, f]));
    const nutrientMeta = Object.fromEntries(ctx.nutrients.map((n) => [n.code, n]));

    const foodWise = [];
    const mealRows = [];
    const nutrientDay = [];
    const foodGroupRows = [];
    const adequacyRows = [];
    const participantRows = [];

    for (const recall of ctx.recalls) {
      let recallEntries = ctx.entries.filter((e) => e.recallId === recall.recallId);
      if (mealFilter) recallEntries = recallEntries.filter((e) => e.meal === mealFilter);

      for (const entry of recallEntries) {
        const calc = calculateFoodEntryNutrients(entry, foodById[entry.foodId], ctx.nutrients);
        foodWise.push(
          flattenNutrientTotals(
            {
              projectId: recall.projectId,
              participantId: recall.participantId,
              recallId: recall.recallId,
              recallDate: recall.date,
              entryId: entry.entryId || entry.id || null,
              meal: entry.meal || null,
              enteredName: entry.enteredName || entry.foodName || null,
              foodId: entry.foodId || null,
              quantity: entry.quantity ?? null,
              unit: entry.unit || entry.unitId || null,
              edibleGrams: entry.grams ?? calc.grams,
            },
            calc.contributions,
            calc.missingNutrientCodes
          )
        );
      }

      const summary = calculateRecallSummary(recall, ctx.entries, ctx.foods, ctx.nutrients);
      nutrientDay.push(
        flattenNutrientTotals(
          {
            projectId: recall.projectId,
            participantId: recall.participantId,
            recallId: recall.recallId,
            recallDate: recall.date,
            status: recall.status,
            entryCount: summary.entryCount,
            referenceVersion: recall.referenceVersionUsed || null,
            calculatedAt: recall.lastRecalculatedAt || recall.latestCalculation?.calculatedAt || null,
          },
          summary.totals,
          summary.missingNutrientCodes
        )
      );

      for (const meal of DEFAULT_MEALS) {
        if (mealFilter && meal !== mealFilter) continue;
        const mealSummary = calculateMealSummary(recallEntries, ctx.foods, ctx.nutrients, meal);
        if (!mealSummary.entryCount) continue;
        mealRows.push(
          flattenNutrientTotals(
            {
              projectId: recall.projectId,
              participantId: recall.participantId,
              recallId: recall.recallId,
              recallDate: recall.date,
              meal,
              entryCount: mealSummary.entryCount,
            },
            mealSummary.totals,
            mealSummary.missingNutrientCodes
          )
        );
      }

      const groups = calculateFoodGroupGrams(recallEntries, ctx.foods, ctx.foodGroups);
      for (const g of Object.values(groups)) {
        if (!g.grams && !g.entryCount) continue;
        foodGroupRows.push({
          projectId: recall.projectId,
          participantId: recall.participantId,
          recallId: recall.recallId,
          recallDate: recall.date,
          meal: mealFilter || 'ALL',
          foodGroupId: g.foodGroupId,
          foodGroupCode: g.code,
          foodGroupName: g.name,
          grams: g.grams,
          entryCount: g.entryCount,
        });
      }

      const participant = ctx.participants.find((p) => p.participantId === recall.participantId);
      const rda = resolveRda(ctx.settings, rdaProfile, participant);
      adequacyRows.push(
        ...buildAdequacyExportRows({
          scopeType: 'recall_day',
          scopeIds: {
            projectId: recall.projectId,
            participantId: recall.participantId,
            recallId: recall.recallId,
            recallDate: recall.date,
          },
          observedMap: summary.totals,
          incompleteByCode: summary.incompleteByCode,
          rdaProfileKey: rda.key,
          rdaMeta: rda.meta,
          rdaValues: rda.values,
          nutrientMeta,
        })
      );
    }

    const participantIds = participantFilter
      ? [participantFilter]
      : [...new Set(ctx.participants.map((p) => p.participantId))];

    for (const pid of participantIds) {
      const participant = ctx.participants.find((p) => p.participantId === pid);
      const summary = calculateParticipantTotals(
        pid,
        ctx.recalls,
        ctx.entries,
        ctx.foods,
        ctx.nutrients
      );
      participantRows.push(
        flattenNutrientTotals(
          {
            projectId: participant?.projectId || projectId || null,
            participantId: pid,
            recallDayCount: summary.recallCount ?? null,
            validRecallDayCount: summary.validRecallDayCount ?? null,
          },
          summary.averages || summary.totals,
          summary.missingNutrientCodes
        )
      );

      const rda = resolveRda(ctx.settings, rdaProfile, participant);
      adequacyRows.push(
        ...buildAdequacyExportRows({
          scopeType: 'participant',
          scopeIds: {
            projectId: participant?.projectId || projectId || null,
            participantId: pid,
            recallId: null,
            recallDate: null,
          },
          observedMap: summary.averages || summary.totals,
          incompleteByCode: summary.incompleteByCode,
          rdaProfileKey: rda.key,
          rdaMeta: rda.meta,
          rdaValues: rda.values,
          nutrientMeta,
          extra: {
            recallDayCount: summary.recallCount ?? null,
            intakeStatistic: 'average_per_day',
          },
        })
      );
    }

    const foodEntries = await fetchFoodEntries();

    return {
      foodEntries,
      foodWiseNutrients: foodWise,
      mealNutrientSummaries: mealRows,
      nutrientSummaries: nutrientDay,
      participantSummaries: participantRows,
      foodGroupSummaries: foodGroupRows,
      adequacyResults: adequacyRows,
    };
  };

  const fetchRows = async () => {
    switch (dataset) {
      case 'combinedPack': {
        return buildAnalysedTables();
      }
      case 'foodWiseNutrients':
      case 'mealNutrientSummaries':
      case 'nutrientSummaries':
      case 'participantSummaries':
      case 'foodGroupSummaries':
      case 'adequacyResults': {
        const tables = await buildAnalysedTables();
        return tables[dataset] || [];
      }
      case 'calculationHistory': {
        const res = await api.getCalculationHistory({ limit: 500 });
        return (res.data || []).map((c) => ({
          calculationId: c.calculationId,
          scopeType: c.scopeType,
          scopeId: c.scopeId,
          referenceVersion: c.referenceVersion,
          calculatedAt: c.calculatedAt,
          triggeredBy: c.triggeredBy,
          note: c.note,
          entryCount: c.result?.entryCount ?? null,
          incompleteFlag: (c.result?.missingNutrientCodes || []).length ? 'Y' : 'N',
        }));
      }
      case 'projects': {
        const res = await api.getProjects();
        return res.error ? [] : res.data;
      }
      case 'participants': {
        const res = await api.getParticipants(projectId ? { projectId } : undefined);
        let rows = res.error ? [] : res.data;
        if (participantFilter) rows = rows.filter((p) => p.participantId === participantFilter);
        return rows;
      }
      case 'recalls': {
        const res = await api.getRecalls(projectId ? { projectId } : undefined);
        let rows = res.error ? [] : res.data;
        if (participantFilter) rows = rows.filter((r) => r.participantId === participantFilter);
        if (recallFilter) rows = rows.filter((r) => r.recallId === recallFilter);
        return rows;
      }
      case 'foodEntries':
        return fetchFoodEntries();
      case 'foods': {
        const res = await api.getFoods();
        return (res.data || []).map(({ nutrients, ...rest }) => ({
          ...rest,
          nutrientCodes: nutrients ? Object.keys(nutrients).length : 0,
        }));
      }
      case 'recipes': {
        const res = await api.getRecipes(projectId ? { projectId } : undefined);
        return (res.data || []).map((r) => ({
          ...r,
          ingredientCount: (r.ingredients || []).length,
          ingredients: JSON.stringify(r.ingredients || []),
        }));
      }
      case 'baskets': {
        const res = await api.getBaskets(projectId ? { projectId } : undefined);
        return (res.data || []).map((b) => ({
          ...b,
          itemCount: (b.items || []).length,
          items: JSON.stringify(b.items || []),
        }));
      }
      case 'foodLists': {
        const res = await api.getFoodLists(projectId ? { projectId } : undefined);
        return (res.data || []).map((l) => ({
          ...l,
          itemCount: (l.items || []).length,
          items: JSON.stringify(l.items || []),
        }));
      }
      case 'nutrients': {
        const res = await api.getNutrients();
        return res.error ? [] : res.data;
      }
      case 'foodGroups': {
        const res = await api.getFoodGroups();
        return res.error ? [] : res.data;
      }
      case 'measures': {
        const res = await api.getMeasures();
        return res.error ? [] : res.data;
      }
      case 'auditLogs': {
        const res = await api.getAuditLogs(500);
        return res.error ? [] : res.data;
      }
      default:
        return [];
    }
  };

  const stampRows = (rows, meta) =>
    includeMetadata === 'yes'
      ? rows.map((row) => ({
          ...row,
          _exportDataset: meta.exportDataset,
          _exportClass: meta.exportClass,
          _referenceVersion: meta.referenceVersion,
          _exportedAt: meta.exportedAt,
          _filterProjectId: meta.filters.projectId,
          _recommendationProfile: meta.filters.rdaProfile,
        }))
      : rows;

  const handleExport = async () => {
    if (!canExport) {
      enqueueSnackbar('You do not have export permission', { variant: 'error' });
      return;
    }
    setBusy(true);
    try {
      const result = await fetchRows();
      const settingsRes = await api.getSettings();
      const referenceVersion = settingsRes.data?.app?.referenceVersion || SOURCE_VERSION;
      const timestamp = new Date().toISOString();
      const classMeta = EXPORT_CLASSES.find((c) => c.id === exportClass);
      const meta = {
        exportClass,
        exportClassLabel: classMeta?.label || exportClass,
        exportDataset: dataset,
        exportFormat: format,
        exportedAt: timestamp,
        exportedBy: currentUser?.id || null,
        exportedByEmail: currentUser?.email || null,
        referenceVersion,
        unitsNote:
          'Nutrient values per calculation rules; adequacy % = observed / recommendation × 100',
        filters: {
          projectId: projectId || null,
          participantId: participantFilter || null,
          recallId: recallFilter || null,
          meal: mealFilter || null,
          rdaProfile: rdaProfile || null,
        },
        appName: settingsRes.data?.app?.appName || 'TGI Nutrient Lab',
      };

      const stamp = timestamp.replace(/[:.]/g, '-');
      const baseName = `nutrient_${exportClass}_${dataset}_${stamp}`;

      if (dataset === 'combinedPack' && result && !Array.isArray(result)) {
        const sheets = [
          { name: 'food_entries_A', rows: stampRows(result.foodEntries || [], { ...meta, exportDataset: 'foodEntries' }) },
          { name: 'food_wise_B', rows: stampRows(result.foodWiseNutrients || [], { ...meta, exportDataset: 'foodWiseNutrients' }) },
          { name: 'meal_summaries_B', rows: stampRows(result.mealNutrientSummaries || [], { ...meta, exportDataset: 'mealNutrientSummaries' }) },
          { name: 'recall_nutrients_B', rows: stampRows(result.nutrientSummaries || [], { ...meta, exportDataset: 'nutrientSummaries' }) },
          { name: 'participant_B', rows: stampRows(result.participantSummaries || [], { ...meta, exportDataset: 'participantSummaries' }) },
          { name: 'food_groups_B', rows: stampRows(result.foodGroupSummaries || [], { ...meta, exportDataset: 'foodGroupSummaries' }) },
          { name: 'adequacy_reports_B', rows: stampRows(result.adequacyResults || [], { ...meta, exportDataset: 'adequacyResults' }) },
        ].filter((s) => (s.rows || []).length > 0);

        if (!sheets.length) {
          enqueueSnackbar('No rows to export for the current filters', { variant: 'warning' });
          setBusy(false);
          return;
        }

        meta.rowCount = sheets.reduce((n, s) => n + s.rows.length, 0);

        if (format === 'json') {
          exportToJSON(
            includeMetadata === 'yes'
              ? { metadata: meta, tables: Object.fromEntries(sheets.map((s) => [s.name, s.rows])) }
              : Object.fromEntries(sheets.map((s) => [s.name, s.rows])),
            `${baseName}.json`
          );
        } else if (format === 'xlsx') {
          exportToXLSXMultiSheet(sheets, `${baseName}.xlsx`);
        } else {
          for (const sheet of sheets) {
            exportToCSV(sheet.rows, `${baseName}_${sheet.name}.csv`);
          }
        }
        enqueueSnackbar(`Exported combined pack (${meta.rowCount} row(s) across ${sheets.length} table(s))`, {
          variant: 'success',
        });
        setBusy(false);
        return;
      }

      const rows = Array.isArray(result) ? result : [];
      if (!rows.length) {
        enqueueSnackbar('No rows to export for the current filters', { variant: 'warning' });
        setBusy(false);
        return;
      }

      meta.rowCount = rows.length;

      if (format === 'json') {
        exportToJSON(includeMetadata === 'yes' ? { metadata: meta, data: rows } : rows, `${baseName}.json`);
      } else {
        const exportRows = stampRows(rows, meta);
        if (format === 'xlsx') {
          exportToXLSX(exportRows, `${baseName}.xlsx`, dataset);
        } else {
          exportToCSV(exportRows, `${baseName}.csv`);
        }
      }

      enqueueSnackbar(`Exported ${rows.length} row(s)`, { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err?.message || 'Export failed', { variant: 'error' });
    }
    setBusy(false);
  };

  if (!canExport) {
    return (
      <Alert severity="warning">Your role does not have permission to export data.</Alert>
    );
  }

  return (
    <Box>
      <PageHeader
        title="Exports"
        subtitle="Hand-in-hand with Analysis: use four-layer filters on Analysis, then download Class A inputs, Class B analysed results, a combined pack, or reference foods (CSV / XLSX / JSON)."
        backFallback="/analysis/nutrients"
      />

      <AnalysisTabs filterParams={filterParams} />

      {fromAnalysis && (
        <Alert severity="success" sx={{ mb: 2, maxWidth: 720 }}>
          Continuing from Analysis. Active four-layer scope will be applied to this export
          {(projectId || participantFilter || recallFilter || mealFilter)
            ? `: ${[
                projectId && `project ${projectId}`,
                participantFilter && `participant ${participantFilter}`,
                recallFilter && `recall ${recallFilter}`,
                mealFilter && `meal ${mealFilter}`,
              ]
                .filter(Boolean)
                .join(', ')}`
            : ' (all records in class/dataset)'}
          .
        </Alert>
      )}

      <Alert severity="info" sx={{ mb: 2, maxWidth: 720 }}>
        <strong>Class A</strong> = entered data (names, quantities, units, mappings).{' '}
        <strong>Class B</strong> = calculated nutrients, food groups and adequacy reports.
        Adequacy is only for dietary participants — not recipes or baskets. Identifiers stay aligned
        so Class A and Class B files can be joined.
        {!fromAnalysis &&
          (projectId || participantFilter || recallFilter || mealFilter) &&
          ` Active filters: ${[
            projectId && `project ${projectId}`,
            participantFilter && `participant ${participantFilter}`,
            recallFilter && `recall ${recallFilter}`,
            mealFilter && `meal ${mealFilter}`,
          ]
            .filter(Boolean)
            .join(', ')}.`}
      </Alert>

      <Stack spacing={2} maxWidth={640}>
        <FormControl>
          <Typography variant="subtitle2" gutterBottom>
            Export class
          </Typography>
          <RadioGroup
            value={exportClass}
            onChange={(e) => {
              const next = e.target.value;
              setExportClass(next);
              setDataset(DEFAULT_DATASET_BY_CLASS[next] || 'foodEntries');
            }}
          >
            {EXPORT_CLASSES.map((c) => (
              <FormControlLabel
                key={c.id}
                value={c.id}
                control={<Radio />}
                label={
                  <Box>
                    <Typography variant="body2">{c.label}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {c.description}
                    </Typography>
                  </Box>
                }
              />
            ))}
          </RadioGroup>
        </FormControl>

        <FormControl fullWidth>
          <InputLabel>Dataset</InputLabel>
          <Select
            label="Dataset"
            value={dataset}
            onChange={(e) => setDataset(e.target.value)}
          >
            {DATASETS.map((d) => (
              <MenuItem key={d.value} value={d.value}>
                {d.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl fullWidth>
          <InputLabel>Project filter (optional)</InputLabel>
          <Select
            label="Project filter (optional)"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <MenuItem value="">All projects</MenuItem>
            {projects.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {(exportClass === 'analysed_results' || exportClass === 'combined') &&
          (dataset === 'adequacyResults' || dataset === 'combinedPack') && (
            <FormControl fullWidth>
              <InputLabel>Recommendation profile (adequacy)</InputLabel>
              <Select
                label="Recommendation profile (adequacy)"
                value={rdaProfile}
                onChange={(e) => setRdaProfile(e.target.value)}
              >
                <MenuItem value="adultFemale">Adult female</MenuItem>
                <MenuItem value="adultMale">Adult male</MenuItem>
                <MenuItem value="child">Child</MenuItem>
              </Select>
            </FormControl>
          )}

        <FormControl>
          <Typography variant="subtitle2" gutterBottom>
            Format
          </Typography>
          <RadioGroup row value={format} onChange={(e) => setFormat(e.target.value)}>
            <FormControlLabel value="csv" control={<Radio />} label="CSV" />
            <FormControlLabel value="xlsx" control={<Radio />} label="XLSX" />
            <FormControlLabel value="json" control={<Radio />} label="JSON" />
          </RadioGroup>
        </FormControl>

        <FormControl>
          <Typography variant="subtitle2" gutterBottom>
            Include metadata (version, calculation date, filters, units note)
          </Typography>
          <RadioGroup
            row
            value={includeMetadata}
            onChange={(e) => setIncludeMetadata(e.target.value)}
          >
            <FormControlLabel value="yes" control={<Radio />} label="Yes" />
            <FormControlLabel value="no" control={<Radio />} label="No" />
          </RadioGroup>
        </FormControl>

        <TextField
          label="Notes"
          value={
            exportClass === 'combined'
              ? 'Combined pack keeps project/participant/recall/food IDs so Class A and Class B tables join.'
              : exportClass === 'analysed_results'
                ? 'Class B includes nutrient summaries and adequacy report variables for the selected scope.'
                : 'Class A exports original inputs only — no adequacy or calculated nutrient totals.'
          }
          slotProps={{ input: { readOnly: true } }}
          fullWidth
        />

        <Button
          variant="contained"
          startIcon={<DownloadIcon />}
          onClick={handleExport}
          disabled={busy}
        >
          {busy ? 'Preparing…' : 'Download export'}
        </Button>
      </Stack>
    </Box>
  );
}
