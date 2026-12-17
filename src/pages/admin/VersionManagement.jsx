import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import { formatDate, formatNutrientValue } from '../../utils/formatters.js';
import BackButton from '../../components/common/BackButton.jsx';


const COMPARE_CODES = ['ENERC', 'PROTCNT', 'FE', 'CA', 'VITC'];

export default function VersionManagement() {
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [versions, setVersions] = useState([]);
  const [foodsBefore, setFoodsBefore] = useState([]);
  const [foodsAfter, setFoodsAfter] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshOpen, setRefreshOpen] = useState(false);
  const [recalcOpen, setRecalcOpen] = useState(false);
  const [notifyPMs, setNotifyPMs] = useState(true);
  const [recalculateDraftsOnly, setRecalculateDraftsOnly] = useState(true);
  const [busy, setBusy] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  const canManage = can(role, 'manage_versions');
  const canSimulate = can(role, 'simulate_refresh');

  const load = useCallback(async () => {
    setLoading(true);
    const [verRes, foodRes, settingsRes] = await Promise.all([
      api.getVersions(),
      api.getFoods(),
      api.getSettings(),
    ]);
    if (!verRes.error) setVersions(verRes.data || []);
    if (!foodRes.error) {
      setFoodsAfter(foodRes.data || []);
      if (!foodsBefore.length) setFoodsBefore(foodRes.data || []);
    }
    if (!settingsRes.error) setSettings(settingsRes.data);
    setLoading(false);
  }, [foodsBefore.length]);

  useEffect(() => {
    load();
  }, [load]);

  const compareRows = useMemo(() => {
    if (!lastRefresh) return [];
    const beforeMap = Object.fromEntries(
      (foodsBefore || []).map((f) => [f.foodId, f])
    );
    const rows = [];
    for (const after of foodsAfter.slice(0, 12)) {
      const before = beforeMap[after.foodId];
      for (const code of COMPARE_CODES) {
        const oldVal = before?.nutrients?.[code]?.value;
        const newVal = after?.nutrients?.[code]?.value;
        rows.push({
          foodId: after.foodId,
          name: after.name,
          code,
          oldVal,
          newVal,
          changed: oldVal !== newVal,
        });
      }
    }
    return rows;
  }, [foodsBefore, foodsAfter, lastRefresh]);

  const runRefresh = async () => {
    setBusy(true);
    const snapshot = await api.getFoods();
    if (!snapshot.error) setFoodsBefore(snapshot.data || []);

    const res =
      typeof api.simulateMonthlyRefresh === 'function'
        ? await api.simulateMonthlyRefresh()
        : { error: { message: 'simulateMonthlyRefresh unavailable' } };

    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      setBusy(false);
      return;
    }

    if (notifyPMs) {
      const usersRes = await api.getUsers();
      const pms = (usersRes.data || []).filter(
        (u) => u.role === 'researcher' || u.role === 'admin'
      );
      for (const pm of pms) {
        await api.createNotification({
          type: 'db_change',
          title: 'Reference data refresh',
          message: `Reference version advanced to ${res.data.referenceVersion}. Decide whether to recalculate draft recalls — completed results are never auto-overwritten.`,
          userId: pm.id,
          link: '/versions',
        });
      }
    }

    setLastRefresh(res.data);
    setRefreshOpen(false);
    setBusy(false);
    enqueueSnackbar(`Refreshed to ${res.data.referenceVersion}`, { variant: 'success' });
    await load();
    if (typeof refresh === 'function') await refresh();
    setRecalcOpen(true);
  };

  const decideRecalculate = async (doRecalc) => {
    setBusy(true);
    if (!doRecalc) {
      enqueueSnackbar('Kept existing calculation results unchanged', { variant: 'info' });
      setRecalcOpen(false);
      setBusy(false);
      return;
    }

    // Explicit decision path:
    // - Drafts-only (default): flag drafts / create new snapshots for non-complete recalls
    // - Include completed: create NEW calculation history versions; prior snapshots retained
    if (recalculateDraftsOnly) {
      const recallsRes = await api.getRecalls();
      const drafts = (recallsRes.data || []).filter((r) => r.status === 'draft');
      let updated = 0;
      for (const recall of drafts) {
        const patch = {
          needsRecalculation: true,
          lastRecalcPromptAt: new Date().toISOString(),
          referenceVersionAtPrompt: lastRefresh?.referenceVersion || null,
        };
        const res = await api.updateRecall(recall.recallId, patch);
        if (!res.error) updated += 1;
      }
      enqueueSnackbar(
        `Flagged ${updated} draft recall(s) for review. Completed results were not overwritten.`,
        { variant: 'success' }
      );
    } else {
      const res = await api.recalculateWithHistory({
        includeCompleted: true,
        note: `Explicit PM decision after refresh to ${lastRefresh?.referenceVersion || 'new version'}`,
      });
      if (res.error) {
        enqueueSnackbar(res.error.message, { variant: 'error' });
        setBusy(false);
        return;
      }
      enqueueSnackbar(
        `${res.data.message} Created ${res.data.createdCount} new calculation version(s); prior results retained.`,
        { variant: 'success' }
      );
    }

    setRecalcOpen(false);
    setBusy(false);
    if (typeof refresh === 'function') await refresh();
  };

  if (!canManage && !canSimulate) {
    return <Alert severity="warning">Version management requires admin permissions.</Alert>;
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <BackButton fallback="/dashboard" />
      </Stack>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" component="h1">
            Version management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Current reference:{' '}
            {settings?.app?.referenceVersion || '—'} · Completed calculations are never
            auto-overwritten
          </Typography>
        </Box>
        {canSimulate && (
          <Button
            variant="contained"
            startIcon={<RefreshIcon />}
            onClick={() => setRefreshOpen(true)}
          >
            Simulate monthly refresh
          </Button>
        )}
      </Stack>

      {loading ? (
        <Alert severity="info">Loading versions…</Alert>
      ) : versions.length === 0 ? (
        <Alert severity="info">No version history yet.</Alert>
      ) : (
        <TableContainer sx={{ overflowX: 'auto', mb: 3 }}>
          <Table size="small" sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow>
                <TableCell>Version</TableCell>
                <TableCell>Released</TableCell>
                <TableCell>Changelog</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {versions.map((v) => (
                <TableRow key={v.versionId} hover>
                  <TableCell>{v.version}</TableCell>
                  <TableCell>{formatDate(v.releasedAt)}</TableCell>
                  <TableCell>{v.changelog}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {lastRefresh && (
        <Box mb={3}>
          <Typography variant="h6" mb={1}>
            Nutrient comparison snapshot (illustrative)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Refresh advances the version label. This table shows pre/post snapshot for selected foods.
          </Typography>
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Food</TableCell>
                  <TableCell>Nutrient</TableCell>
                  <TableCell align="right">Before</TableCell>
                  <TableCell align="right">After</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {compareRows.slice(0, 40).map((row) => (
                  <TableRow key={`${row.foodId}-${row.code}`}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.code}</TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(row.oldVal)}
                    </TableCell>
                    <TableCell align="right">
                      {formatNutrientValue(row.newVal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      <Dialog open={refreshOpen} onClose={() => setRefreshOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Simulate monthly reference refresh?</DialogTitle>
        <DialogContent>
          <Typography mb={2} sx={{ overflowWrap: 'anywhere' }}>
            This action advances the reference version, updates food sourceVersion tags, and
            writes an audit/notification entry. Completed calculation results are never
            auto-overwritten.
          </Typography>
          <FormControlLabel
            control={
              <Switch checked={notifyPMs} onChange={(e) => setNotifyPMs(e.target.checked)} />
            }
            label="Notify project managers / researchers"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRefreshOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={runRefresh} disabled={busy}>
            {busy ? 'Refreshing…' : 'Run refresh'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={recalcOpen} onClose={() => setRecalcOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Recalculate after refresh?</DialogTitle>
        <DialogContent>
          <Typography mb={2}>
            Choose whether to flag recalls for recalculation. Completed recalls are never
            overwritten automatically.
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={recalculateDraftsOnly}
                onChange={(e) => setRecalculateDraftsOnly(e.target.checked)}
              />
            }
            label="Drafts only: flag for review (recommended)"
          />
          <Typography variant="body2" color="text.secondary" mt={1}>
            Turning this off creates <strong>new</strong> calculation history versions for
            completed recalls as well. Prior results are retained — never silently replaced.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => decideRecalculate(false)} disabled={busy}>
            Keep existing results
          </Button>
          <Button variant="contained" onClick={() => decideRecalculate(true)} disabled={busy}>
            {recalculateDraftsOnly ? 'Flag drafts' : 'Create new calculation versions'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
