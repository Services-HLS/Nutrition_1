import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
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
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DownloadIcon from '@mui/icons-material/Download';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import {
  getSampleImportTemplate,
  parseCSV,
  parseXLSX,
  validateImportRows,
} from '../../services/importExport.js';
import { can } from '../../utils/permissions.js';
import DietCalPanel from '../../components/common/DietCalPanel';

/** Canonical fields expected by the import validator (BRD column-mapping). */
const TARGET_FIELDS = [
  { key: 'projectId', label: 'Project ID', required: true },
  { key: 'participantId', label: 'Participant ID', required: true },
  { key: 'recallDate', label: 'Recall date', required: true },
  { key: 'meal', label: 'Meal', required: true },
  { key: 'foodCode', label: 'Food code', required: true },
  { key: 'grams', label: 'Grams', required: true },
  { key: 'notes', label: 'Notes', required: false },
  { key: 'quantity', label: 'Quantity', required: false },
  { key: 'unitId', label: 'Unit', required: false },
  { key: 'dishDescription', label: 'Dish description', required: false },
];

const ALIAS_MAP = {
  projectId: ['projectid', 'project_id', 'project', 'projectcode'],
  participantId: ['participantid', 'participant_id', 'participant', 'subjectid', 'subject_id'],
  recallDate: ['recalldate', 'recall_date', 'date', 'intakedate', 'intake_date'],
  meal: ['meal', 'mealname', 'meal_name', 'occasion'],
  foodCode: ['foodcode', 'food_code', 'food', 'code', 'foodid'],
  grams: ['grams', 'gram', 'qty_g', 'amount_g', 'ediblegrams'],
  notes: ['notes', 'note', 'comment', 'comments'],
  quantity: ['quantity', 'qty', 'amount'],
  unitId: ['unitid', 'unit', 'unit_id', 'measure'],
  dishDescription: ['dishdescription', 'dish', 'menu', 'description'],
};

function normalizeHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function autoMapColumns(headers) {
  const mapping = {};
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));
  for (const field of TARGET_FIELDS) {
    const aliases = ALIAS_MAP[field.key] || [field.key.toLowerCase()];
    const hit = normalized.find((h) => aliases.includes(h.norm) || h.norm === field.key.toLowerCase());
    mapping[field.key] = hit ? hit.raw : '';
  }
  return mapping;
}

function applyColumnMapping(rawRows, mapping) {
  return (rawRows || []).map((row, index) => {
    const mapped = { sourceRow: index + 2 };
    for (const field of TARGET_FIELDS) {
      const col = mapping[field.key];
      mapped[field.key] = col ? row[col] : undefined;
    }
    return mapped;
  });
}

export default function BulkImport() {
  const { enqueueSnackbar } = useSnackbar();
  const { role } = useAuth();
  const { refresh } = useData();

  const [foods, setFoods] = useState([]);
  const [projects, setProjects] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [fileName, setFileName] = useState('');
  const [rawHeaders, setRawHeaders] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [step, setStep] = useState('upload'); // upload | map | preview
  const [parseErrors, setParseErrors] = useState([]);
  const [validationErrors, setValidationErrors] = useState([]);
  const [validRows, setValidRows] = useState([]);
  const [importing, setImporting] = useState(false);

  const canImport = can(role, 'import_data');

  const loadContext = useCallback(async () => {
    const [foodRes, projRes, partRes] = await Promise.all([
      api.getFoods(),
      api.getProjects(),
      api.getParticipants(),
    ]);
    if (!foodRes.error) setFoods(foodRes.data || []);
    if (!projRes.error) setProjects(projRes.data || []);
    if (!partRes.error) setParticipants(partRes.data || []);
  }, []);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const resetAll = () => {
    setParseErrors([]);
    setValidationErrors([]);
    setValidRows([]);
    setRawHeaders([]);
    setRawRows([]);
    setColumnMap({});
    setStep('upload');
    setFileName('');
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setFileName(file.name);
    setParseErrors([]);
    setValidationErrors([]);
    setValidRows([]);

    const lower = file.name.toLowerCase();
    let parsed;
    if (lower.endsWith('.csv')) {
      parsed = await parseCSV(file);
    } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      parsed = await parseXLSX(file);
    } else {
      enqueueSnackbar('Please select a CSV or XLSX file', { variant: 'error' });
      setFileName('');
      return;
    }

    setParseErrors(parsed.errors || []);
    if ((parsed.errors || []).length && !(parsed.data || []).length) {
      enqueueSnackbar('Failed to parse file', { variant: 'error' });
      return;
    }

    const rows = parsed.data || [];
    const headers =
      parsed.meta?.fields ||
      (rows[0] ? Object.keys(rows[0]) : []);
    setRawHeaders(headers);
    setRawRows(rows);
    setColumnMap(autoMapColumns(headers));
    setStep('map');
    enqueueSnackbar('File parsed — map columns to continue', { variant: 'info' });
  };

  const requiredMapped = useMemo(
    () => TARGET_FIELDS.filter((f) => f.required).every((f) => columnMap[f.key]),
    [columnMap]
  );

  const runValidation = () => {
    if (!requiredMapped) {
      enqueueSnackbar('Map all required columns first', { variant: 'warning' });
      return;
    }
    const mappedRows = applyColumnMapping(rawRows, columnMap);
    const { validRows: valid, errors } = validateImportRows(mappedRows, {
      foods,
      projects,
      participants,
    });
    setValidRows(valid);
    setValidationErrors(errors);
    setStep('preview');
    if (errors.length) {
      enqueueSnackbar(`${errors.length} validation issue(s) found`, { variant: 'warning' });
    } else {
      enqueueSnackbar(`${valid.length} valid row(s) ready to import`, { variant: 'success' });
    }
  };

  const confirmImport = async () => {
    if (!validRows.length) {
      enqueueSnackbar('No valid rows to import', { variant: 'error' });
      return;
    }
    setImporting(true);

    const recallKey = (row) =>
      `${row.projectId}|${row.participantId}|${row.recallDate}`;
    const recallMap = new Map();
    let createdRecalls = 0;
    let createdEntries = 0;
    let failed = 0;

    for (const row of validRows) {
      const key = recallKey(row);
      let recallId = recallMap.get(key);

      if (!recallId) {
        const existing = await api.getRecalls({
          projectId: row.projectId,
          participantId: row.participantId,
        });
        const match = (existing.data || []).find((r) => r.date === row.recallDate);
        if (match) {
          recallId = match.recallId;
        } else {
          const created = await api.createRecall({
            projectId: row.projectId,
            participantId: row.participantId,
            date: row.recallDate,
            status: 'draft',
            wipStatus: 'draft',
          });
          if (created.error) {
            failed += 1;
            continue;
          }
          recallId = created.data.recallId;
          createdRecalls += 1;
        }
        recallMap.set(key, recallId);
      }

      const entryRes = await api.createFoodEntry({
        recallId,
        foodId: row.foodId,
        grams: row.grams,
        quantity: row.quantity ?? row.grams,
        unitId: row.unitId || 'g',
        meal: row.meal,
        notes: row.notes,
        dishDescription: row.dishDescription || null,
        status: 'confirmed',
      });
      if (entryRes.error) failed += 1;
      else createdEntries += 1;
    }

    setImporting(false);
    if (typeof refresh === 'function') await refresh();

    if (failed) {
      enqueueSnackbar(
        `Import finished with errors: ${createdEntries} entries, ${createdRecalls} recalls, ${failed} failed`,
        { variant: 'warning' }
      );
    } else {
      enqueueSnackbar(
        `Imported ${createdEntries} food entries across ${createdRecalls} new recall(s)`,
        { variant: 'success' }
      );
    }
    resetAll();
  };

  if (!canImport) {
    return (
      <Alert severity="warning">
        Your role does not have permission to import dietary recall data.
      </Alert>
    );
  }

  const allErrors = [...parseErrors, ...validationErrors];

  return (
    <Box>
      <Typography variant="h4" component="h1" mb={0.5}>
        Bulk import
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Upload CSV/XLSX, map source columns to canonical fields, validate, then import into local storage.
      </Typography>

      <Stack
        className="gi-toolbar"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        mb={3}
        flexWrap="wrap"
        useFlexGap
      >
        <Button
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={() => {
            getSampleImportTemplate();
            enqueueSnackbar('Sample template downloaded', { variant: 'success' });
          }}
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        >
          Download sample template
        </Button>
        <Button
          variant="contained"
          component="label"
          startIcon={<CloudUploadIcon />}
          sx={{ width: { xs: '100%', sm: 'auto' } }}
        >
          Select CSV / XLSX
          <input
            type="file"
            hidden
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={handleFile}
          />
        </Button>
        {step !== 'upload' && (
          <Button onClick={resetAll} sx={{ width: { xs: '100%', sm: 'auto' } }}>
            Reset
          </Button>
        )}
      </Stack>

      {fileName && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Selected file: {fileName} · Step: {step}
        </Alert>
      )}

      {step === 'map' && (
        <DietCalPanel title="Column mapping" sx={{ mb: 3 }}>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Map each required field to a column from your file. Auto-mapping is applied where headers match.
          </Typography>
          <TableContainer className="table-scroll">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Target field</TableCell>
                  <TableCell>Required</TableCell>
                  <TableCell>Source column</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {TARGET_FIELDS.map((field) => (
                  <TableRow key={field.key}>
                    <TableCell>{field.label}</TableCell>
                    <TableCell>{field.required ? 'Yes' : 'No'}</TableCell>
                    <TableCell>
                      <FormControl size="small" fullWidth>
                        <InputLabel>Column</InputLabel>
                        <Select
                          label="Column"
                          value={columnMap[field.key] || ''}
                          onChange={(e) =>
                            setColumnMap((m) => ({ ...m, [field.key]: e.target.value }))
                          }
                        >
                          <MenuItem value="">— Not mapped —</MenuItem>
                          {rawHeaders.map((h) => (
                            <MenuItem key={h} value={h}>
                              {h}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            mt={2}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            <Button
              variant="contained"
              onClick={runValidation}
              disabled={!requiredMapped}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Validate mapped rows
            </Button>
          </Stack>
        </DietCalPanel>
      )}

      {allErrors.length > 0 && step === 'preview' && (
        <Box mb={3}>
          <Typography variant="h6" mb={1}>
            Validation errors ({allErrors.length})
          </Typography>
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto', maxHeight: 280 }}>
            <Table size="small" stickyHeader sx={{ minWidth: 480 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Row</TableCell>
                  <TableCell>Code</TableCell>
                  <TableCell>Message</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {allErrors.map((err, idx) => (
                  <TableRow key={`${err.row}-${idx}`}>
                    <TableCell>{err.row ?? '—'}</TableCell>
                    <TableCell>{err.code || '—'}</TableCell>
                    <TableCell>{err.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {validRows.length > 0 && step === 'preview' && (
        <Box mb={3}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1}
            mb={1}
          >
            <Typography variant="h6">Preview valid rows ({validRows.length})</Typography>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              flexWrap="wrap"
              useFlexGap
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              <Button onClick={() => setStep('map')} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                Back to mapping
              </Button>
              <Button
                variant="contained"
                onClick={confirmImport}
                disabled={importing}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {importing ? 'Importing…' : 'Confirm import'}
              </Button>
            </Stack>
          </Stack>
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto', maxHeight: 360 }}>
            <Table size="small" stickyHeader sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Source row</TableCell>
                  <TableCell>Project</TableCell>
                  <TableCell>Participant</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Meal</TableCell>
                  <TableCell>Food</TableCell>
                  <TableCell align="right">Grams</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {validRows.map((row) => (
                  <TableRow key={`${row.sourceRow}-${row.foodCode}-${row.meal}`}>
                    <TableCell>{row.sourceRow}</TableCell>
                    <TableCell>{row.projectId}</TableCell>
                    <TableCell>{row.participantId}</TableCell>
                    <TableCell>{row.recallDate}</TableCell>
                    <TableCell>{row.meal}</TableCell>
                    <TableCell>{row.foodName || row.foodCode}</TableCell>
                    <TableCell align="right">{row.grams}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {step === 'upload' && (
        <Alert severity="info">
          Download the sample template or select a CSV/XLSX file. You will map columns before validation.
        </Alert>
      )}
    </Box>
  );
}
