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
  IMPORT_TYPES,
  getSampleImportTemplate,
  parseCSV,
  parseXLSX,
  validateImportRows,
} from '../../services/importExport.js';
import { can } from '../../utils/permissions.js';
import DietCalPanel from '../../components/common/DietCalPanel';
import PageHeader from '../../components/common/PageHeader.jsx';

const FIELDS_BY_TYPE = {
  dietary_recall: [
    { key: 'projectId', label: 'Project ID', required: false },
    { key: 'participantId', label: 'Participant ID', required: true },
    { key: 'recallDate', label: 'Recall date', required: true },
    { key: 'meal', label: 'Meal (or Full day)', required: true },
    { key: 'foodCode', label: 'Food code', required: false },
    { key: 'foodName', label: 'Food name', required: false },
    { key: 'quantity', label: 'Quantity', required: false },
    { key: 'unitId', label: 'Unit', required: false },
    { key: 'grams', label: 'Grams', required: false },
    { key: 'notes', label: 'Notes', required: false },
    { key: 'dishDescription', label: 'Dish description', required: false },
  ],
  recipe: [
    { key: 'recordId', label: 'Recipe ID', required: false },
    { key: 'recordName', label: 'Recipe name', required: true },
    { key: 'projectId', label: 'Project ID', required: false },
    { key: 'foodCode', label: 'Food code', required: false },
    { key: 'foodName', label: 'Food name', required: false },
    { key: 'quantity', label: 'Quantity', required: false },
    { key: 'unitId', label: 'Unit', required: false },
    { key: 'grams', label: 'Grams', required: false },
    { key: 'notes', label: 'Notes', required: false },
  ],
  basket: [
    { key: 'recordId', label: 'Basket ID', required: false },
    { key: 'recordName', label: 'Basket name', required: true },
    { key: 'projectId', label: 'Project ID', required: false },
    { key: 'foodCode', label: 'Food code', required: false },
    { key: 'foodName', label: 'Food name', required: false },
    { key: 'quantity', label: 'Quantity', required: false },
    { key: 'unitId', label: 'Unit', required: false },
    { key: 'grams', label: 'Grams', required: false },
    { key: 'notes', label: 'Notes', required: false },
  ],
  food_list: [
    { key: 'recordId', label: 'List ID', required: false },
    { key: 'recordName', label: 'List name', required: true },
    { key: 'projectId', label: 'Project ID', required: false },
    { key: 'foodCode', label: 'Food code', required: false },
    { key: 'foodName', label: 'Food name', required: false },
    { key: 'quantity', label: 'Quantity', required: false },
    { key: 'unitId', label: 'Unit', required: false },
    { key: 'grams', label: 'Grams', required: false },
    { key: 'notes', label: 'Notes', required: false },
  ],
  reference_food: [
    { key: 'foodCode', label: 'Food code', required: true },
    { key: 'foodName', label: 'Food name', required: true },
    { key: 'foodGroupId', label: 'Food group ID', required: false },
    { key: 'aliases', label: 'Aliases', required: false },
    { key: 'source', label: 'Source', required: false },
    { key: 'notes', label: 'Notes', required: false },
  ],
};

const ALIAS_MAP = {
  projectId: ['projectid', 'project_id', 'project', 'projectcode'],
  participantId: ['participantid', 'participant_id', 'participant', 'subjectid', 'subject_id'],
  recallDate: ['recalldate', 'recall_date', 'date', 'intakedate', 'intake_date'],
  meal: ['meal', 'mealname', 'meal_name', 'occasion'],
  foodCode: ['foodcode', 'food_code', 'food', 'code', 'foodid'],
  foodName: ['foodname', 'food_name', 'name'],
  grams: ['grams', 'gram', 'qty_g', 'amount_g', 'ediblegrams'],
  notes: ['notes', 'note', 'comment', 'comments'],
  quantity: ['quantity', 'qty', 'amount'],
  unitId: ['unitid', 'unit', 'unit_id', 'measure'],
  dishDescription: ['dishdescription', 'dish', 'menu', 'description'],
  recordId: ['recordid', 'record_id', 'recipeid', 'basketid', 'listid', 'id'],
  recordName: ['recordname', 'record_name', 'recipename', 'basketname', 'listname', 'name'],
  foodGroupId: ['foodgroupid', 'food_group_id', 'group', 'groupid'],
  aliases: ['aliases', 'alias', 'localnames'],
  source: ['source', 'datasource'],
};

function normalizeHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function autoMapColumns(headers, fields) {
  const mapping = {};
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));
  for (const field of fields) {
    const aliases = ALIAS_MAP[field.key] || [field.key.toLowerCase()];
    const hit = normalized.find((h) => aliases.includes(h.norm) || h.norm === field.key.toLowerCase());
    mapping[field.key] = hit ? hit.raw : '';
  }
  return mapping;
}

function applyColumnMapping(rawRows, mapping, fields) {
  return (rawRows || []).map((row, index) => {
    const mapped = { sourceRow: index + 2 };
    for (const field of fields) {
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

  const [importType, setImportType] = useState('dietary_recall');
  const [foods, setFoods] = useState([]);
  const [projects, setProjects] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [measures, setMeasures] = useState([]);
  const [fileName, setFileName] = useState('');
  const [rawHeaders, setRawHeaders] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [step, setStep] = useState('upload');
  const [parseErrors, setParseErrors] = useState([]);
  const [validationErrors, setValidationErrors] = useState([]);
  const [validRows, setValidRows] = useState([]);
  const [importing, setImporting] = useState(false);

  const canImport = can(role, 'import_data');
  const canProposeFoods = can(role, 'propose_foods') || can(role, 'manage_foods');
  const targetFields = FIELDS_BY_TYPE[importType] || FIELDS_BY_TYPE.dietary_recall;

  const loadContext = useCallback(async () => {
    const [foodRes, projRes, partRes, measRes] = await Promise.all([
      api.getFoods(),
      api.getProjects(),
      api.getParticipants(),
      api.getMeasures(),
    ]);
    if (!foodRes.error) setFoods(foodRes.data || []);
    if (!projRes.error) setProjects(projRes.data || []);
    if (!partRes.error) setParticipants(partRes.data || []);
    if (!measRes.error) setMeasures(measRes.data || []);
  }, []);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const resetAll = () => {
    setFileName('');
    setRawHeaders([]);
    setRawRows([]);
    setColumnMap({});
    setStep('upload');
    setParseErrors([]);
    setValidationErrors([]);
    setValidRows([]);
  };

  const handleImportTypeChange = (next) => {
    setImportType(next);
    resetAll();
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileName(file.name);
    setParseErrors([]);
    setValidationErrors([]);
    setValidRows([]);

    const isXlsx = /\.xlsx?$/i.test(file.name);
    const parsed = isXlsx ? await parseXLSX(file) : await parseCSV(file);
    if (parsed.errors?.length) {
      setParseErrors(parsed.errors);
      enqueueSnackbar('File parsed with errors', { variant: 'warning' });
    }
    const rows = parsed.data || [];
    if (!rows.length) {
      enqueueSnackbar('No data rows found', { variant: 'error' });
      return;
    }
    const headers = Object.keys(rows[0] || {});
    setRawHeaders(headers);
    setRawRows(rows);
    setColumnMap(autoMapColumns(headers, targetFields));
    setStep('map');
  };

  const requiredMapped = useMemo(() => {
    if (importType === 'dietary_recall' || importType === 'recipe' || importType === 'basket' || importType === 'food_list') {
      const foodMapped = Boolean(columnMap.foodCode || columnMap.foodName);
      const qtyMapped = Boolean(columnMap.grams || columnMap.quantity);
      const baseOk = targetFields.filter((f) => f.required).every((f) => columnMap[f.key]);
      return baseOk && foodMapped && qtyMapped;
    }
    return targetFields.filter((f) => f.required).every((f) => columnMap[f.key]);
  }, [columnMap, targetFields, importType]);

  const runValidation = () => {
    if (!requiredMapped) {
      enqueueSnackbar('Map all required columns first (including food + grams or quantity)', {
        variant: 'warning',
      });
      return;
    }
    const mappedRows = applyColumnMapping(rawRows, columnMap, targetFields);
    const { validRows: valid, errors } = validateImportRows(mappedRows, {
      foods,
      projects,
      participants,
      measures,
      importType,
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

  const confirmDietaryImport = async () => {
    const recallKey = (row) => `${row.projectId || 'IND'}|${row.participantId}|${row.recallDate}`;
    const recallMap = new Map();
    let createdRecalls = 0;
    let createdEntries = 0;
    let failed = 0;

    for (const row of validRows) {
      const key = recallKey(row);
      let recallId = recallMap.get(key);

      if (!recallId) {
        const existing = await api.getRecalls({
          projectId: row.projectId || undefined,
          participantId: row.participantId,
        });
        const match = (existing.data || []).find((r) => r.date === row.recallDate);
        if (match) {
          recallId = match.recallId;
        } else {
          const created = await api.createRecall({
            projectId: row.projectId || null,
            participantId: row.participantId,
            date: row.recallDate,
            status: 'draft',
            wipStatus: 'draft',
            entryStyle: row.meal === 'Full day' ? 'fullday' : 'mealwise',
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
        measureId: row.measureId || null,
        meal: row.meal,
        notes: row.notes,
        dishDescription: row.dishDescription || null,
        status: 'confirmed',
      });
      if (entryRes.error) failed += 1;
      else createdEntries += 1;
    }

    return { createdRecalls, createdEntries, failed, label: 'food entries' };
  };

  const confirmCompositionImport = async () => {
    const groups = new Map();
    for (const row of validRows) {
      const key = `${row.recordId || row.recordName}|${row.projectId || ''}`;
      if (!groups.has(key)) {
        groups.set(key, {
          recordId: row.recordId,
          recordName: row.recordName,
          projectId: row.projectId || null,
          items: [],
        });
      }
      groups.get(key).items.push({
        foodId: row.foodId,
        grams: row.grams,
        quantity: row.quantity ?? row.grams,
        unitId: row.unitId || 'g',
        notes: row.notes,
      });
    }

    let created = 0;
    let failed = 0;
    for (const group of groups.values()) {
      const ingredients = group.items.map((item) => ({
        foodId: item.foodId,
        grams: item.grams,
        quantity: item.quantity,
        unitId: item.unitId,
        notes: item.notes,
      }));
      let res;
      if (importType === 'recipe') {
        res = await api.createRecipe({
          name: group.recordName,
          projectId: group.projectId,
          ingredients,
          status: 'draft',
        });
      } else if (importType === 'basket') {
        res = await api.createBasket({
          name: group.recordName,
          projectId: group.projectId,
          items: ingredients,
        });
      } else {
        res = await api.createFoodList({
          name: group.recordName,
          projectId: group.projectId,
          items: ingredients.map((i) => ({ foodId: i.foodId, quantity: i.quantity || 1 })),
        });
      }
      if (res?.error) failed += 1;
      else created += 1;
    }
    return { createdRecalls: created, createdEntries: validRows.length, failed, label: importType };
  };

  const confirmReferenceImport = async () => {
    if (!canProposeFoods) {
      enqueueSnackbar('Your role cannot propose reference foods', { variant: 'error' });
      return { createdRecalls: 0, createdEntries: 0, failed: validRows.length, label: 'reference foods' };
    }
    let created = 0;
    let failed = 0;
    for (const row of validRows) {
      const res = await api.submitFoodApproval({
        code: row.foodCode,
        name: row.foodName,
        foodGroupId: row.foodGroupId,
        aliases: row.aliases,
        source: row.source,
        notes: row.notes,
        nutrients: {},
      });
      if (res.error) failed += 1;
      else created += 1;
    }
    return { createdRecalls: 0, createdEntries: created, failed, label: 'reference food proposals' };
  };

  const confirmImport = async () => {
    if (!validRows.length) {
      enqueueSnackbar('No valid rows to import', { variant: 'error' });
      return;
    }
    setImporting(true);
    let summary;
    try {
      if (importType === 'dietary_recall') summary = await confirmDietaryImport();
      else if (importType === 'reference_food') summary = await confirmReferenceImport();
      else summary = await confirmCompositionImport();
    } finally {
      setImporting(false);
    }

    if (typeof refresh === 'function') await refresh();

    if (summary.failed) {
      enqueueSnackbar(
        `Import finished with errors: ${summary.createdEntries} rows / ${summary.createdRecalls} records, ${summary.failed} failed`,
        { variant: 'warning' }
      );
    } else {
      enqueueSnackbar(
        `Imported ${summary.createdEntries} row(s) as ${summary.label} (${summary.createdRecalls} new record(s))`,
        { variant: 'success' }
      );
    }
    resetAll();
  };

  if (!canImport) {
    return (
      <Alert severity="warning">
        Your role does not have permission to import data.
      </Alert>
    );
  }

  const allErrors = [...parseErrors, ...validationErrors];

  return (
    <Box>
      <PageHeader
        title="Bulk import"
        subtitle="Choose import type, upload CSV/XLSX, map columns, validate, then import. Valid rows are kept even when other rows fail validation."
        backFallback="/dashboard"
      />

      <FormControl size="small" sx={{ minWidth: 280, mb: 2, width: { xs: '100%', sm: 'auto' } }}>
        <InputLabel id="import-type">Import type</InputLabel>
        <Select
          labelId="import-type"
          label="Import type"
          value={importType}
          onChange={(e) => handleImportTypeChange(e.target.value)}
        >
          {IMPORT_TYPES.map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <Typography variant="body2" color="text.secondary" mb={2}>
        {IMPORT_TYPES.find((t) => t.id === importType)?.description}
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
            getSampleImportTemplate(importType);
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
          Selected file: {fileName} · Type: {importType} · Step: {step}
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
                {targetFields.map((field) => (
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
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} mt={2}>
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
          <Alert severity="info" sx={{ mb: 1 }}>
            Invalid rows are listed below; successfully validated rows remain available to import.
          </Alert>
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
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap>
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
            <Table size="small" stickyHeader sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Source row</TableCell>
                  {importType === 'dietary_recall' ? (
                    <>
                      <TableCell>Project</TableCell>
                      <TableCell>Participant</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Meal</TableCell>
                    </>
                  ) : importType === 'reference_food' ? (
                    <>
                      <TableCell>Code</TableCell>
                      <TableCell>Group</TableCell>
                      <TableCell>Source</TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell>Record</TableCell>
                      <TableCell>Project</TableCell>
                    </>
                  )}
                  <TableCell>Food</TableCell>
                  <TableCell align="right">Grams</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {validRows.map((row) => (
                  <TableRow key={`${row.sourceRow}-${row.foodCode || row.foodName}-${row.meal || row.recordName}`}>
                    <TableCell>{row.sourceRow}</TableCell>
                    {importType === 'dietary_recall' ? (
                      <>
                        <TableCell>{row.projectId || '—'}</TableCell>
                        <TableCell>{row.participantId}</TableCell>
                        <TableCell>{row.recallDate}</TableCell>
                        <TableCell>{row.meal}</TableCell>
                      </>
                    ) : importType === 'reference_food' ? (
                      <>
                        <TableCell>{row.foodCode}</TableCell>
                        <TableCell>{row.foodGroupId || '—'}</TableCell>
                        <TableCell>{row.source}</TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell>{row.recordName || row.recordId}</TableCell>
                        <TableCell>{row.projectId || '—'}</TableCell>
                      </>
                    )}
                    <TableCell>{row.foodName || row.foodCode}</TableCell>
                    <TableCell align="right">{row.grams ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {step === 'upload' && (
        <Alert severity="info">
          Download the sample template for this import type or select a CSV/XLSX file. You will map columns
          before validation.
        </Alert>
      )}
    </Box>
  );
}
