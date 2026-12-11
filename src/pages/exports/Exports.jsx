import { useCallback, useEffect, useState } from 'react';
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
import { exportToCSV, exportToJSON, exportToXLSX } from '../../services/importExport.js';
import { can } from '../../utils/permissions.js';
import { SOURCE_VERSION } from '../../data/seedData.js';
import { EXPORT_CLASSES } from '../../data/workflowConstants.js';

const CLASS_A_DATASETS = [
  { value: 'projects', label: 'Projects' },
  { value: 'participants', label: 'Participants' },
  { value: 'recalls', label: 'Recalls' },
  { value: 'foodEntries', label: 'Food entries' },
  { value: 'foodLists', label: 'Food lists' },
  { value: 'recipes', label: 'Recipes' },
  { value: 'baskets', label: 'Food baskets' },
  { value: 'auditLogs', label: 'Audit logs' },
];

const CLASS_B_DATASETS = [
  { value: 'foods', label: 'Foods' },
  { value: 'nutrients', label: 'Nutrients' },
  { value: 'foodGroups', label: 'Food groups' },
  { value: 'measures', label: 'Household measures' },
];

export default function Exports() {
  const [searchParams] = useSearchParams();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  useData();

  const [exportClass, setExportClass] = useState('study_analysis');
  const [dataset, setDataset] = useState('participants');
  const [format, setFormat] = useState('csv');
  const [projectId, setProjectId] = useState(searchParams.get('projectId') || '');
  const participantFilter = searchParams.get('participantId') || '';
  const recallFilter = searchParams.get('recallId') || '';
  const mealFilter = searchParams.get('meal') || '';
  const [projects, setProjects] = useState([]);
  const [includeMetadata, setIncludeMetadata] = useState('yes');
  const [busy, setBusy] = useState(false);

  const DATASETS = exportClass === 'reference_pack' ? CLASS_B_DATASETS : CLASS_A_DATASETS;

  const canExport = can(role, 'export_data');

  const loadProjects = useCallback(async () => {
    const res = await api.getProjects();
    if (!res.error) setProjects(res.data || []);
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const fetchRows = async () => {
    switch (dataset) {
      case 'projects': {
        const res = await api.getProjects();
        return res.error ? [] : res.data;
      }
      case 'participants': {
        const res = await api.getParticipants(
          projectId ? { projectId } : undefined
        );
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
      case 'foodEntries': {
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
          const recalls = await api.getRecalls(participantFilter ? { participantId: participantFilter } : undefined);
          const ids = new Set((recalls.data || []).map((r) => r.recallId));
          rows = rows.filter((e) => ids.has(e.recallId));
        }
        return rows;
      }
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

  const handleExport = async () => {
    if (!canExport) {
      enqueueSnackbar('You do not have export permission', { variant: 'error' });
      return;
    }
    setBusy(true);
    try {
      const rows = await fetchRows();
      if (!rows.length) {
        enqueueSnackbar('No rows to export for the current filters', { variant: 'warning' });
        setBusy(false);
        return;
      }

      const settingsRes = await api.getSettings();
      const referenceVersion =
        settingsRes.data?.app?.referenceVersion || SOURCE_VERSION;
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
        unitsNote: 'Nutrient values as stored in the local dataset',
        filters: {
          projectId: projectId || null,
          participantId: participantFilter || null,
          recallId: recallFilter || null,
          meal: mealFilter || null,
        },
        rowCount: rows.length,
        appName: settingsRes.data?.app?.appName || 'Nutrient Calculator',
      };

      const stamp = timestamp.replace(/[:.]/g, '-');
      const baseName = `nutrient_${exportClass}_${dataset}_${stamp}`;

      if (format === 'json') {
        const payload =
          includeMetadata === 'yes' ? { metadata: meta, data: rows } : rows;
        exportToJSON(payload, `${baseName}.json`);
      } else {
        const exportRows =
          includeMetadata === 'yes'
            ? rows.map((row) => ({
                ...row,
                _exportDataset: meta.exportDataset,
                _referenceVersion: meta.referenceVersion,
                _exportedAt: meta.exportedAt,
                _filterProjectId: meta.filters.projectId,
              }))
            : rows;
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
      <Typography variant="h4" component="h1" mb={0.5}>
        Exports
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Two export classes: study/analysis packs and reference data packs (BRD).
        {(projectId || participantFilter || recallFilter || mealFilter) &&
          ` Filters from analysis: ${[
            projectId && `project ${projectId}`,
            participantFilter && `participant ${participantFilter}`,
            recallFilter && `recall ${recallFilter}`,
            mealFilter && `meal ${mealFilter}`,
          ]
            .filter(Boolean)
            .join(', ')}.`}
      </Typography>

      <Stack spacing={2} maxWidth={560}>
        <FormControl>
          <Typography variant="subtitle2" gutterBottom>
            Export class
          </Typography>
          <RadioGroup
            value={exportClass}
            onChange={(e) => {
              const next = e.target.value;
              setExportClass(next);
              setDataset(next === 'reference_pack' ? 'foods' : 'participants');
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

        <FormControl>
          <Typography variant="subtitle2" gutterBottom>
            Format
          </Typography>
          <RadioGroup
            row
            value={format}
            onChange={(e) => setFormat(e.target.value)}
          >
            <FormControlLabel value="csv" control={<Radio />} label="CSV" />
            <FormControlLabel value="xlsx" control={<Radio />} label="XLSX" />
            <FormControlLabel value="json" control={<Radio />} label="JSON" />
          </RadioGroup>
        </FormControl>

        <FormControl>
          <Typography variant="subtitle2" gutterBottom>
            Include metadata (IDs, units note, version, timestamp, filters)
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
          value="Export includes selected dataset rows and optional metadata."
          InputProps={{ readOnly: true }}
          fullWidth
        />

        <Button
          variant="contained"
          startIcon={<DownloadIcon />}
          onClick={handleExport}
          disabled={busy}
        >
          {busy ? 'Preparing…' : 'Download'}
        </Button>
      </Stack>
    </Box>
  );
}
