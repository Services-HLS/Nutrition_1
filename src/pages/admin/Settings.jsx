import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import SaveIcon from '@mui/icons-material/Save';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import PageHeader from '../../components/common/PageHeader.jsx';

const RDA_CODES = [
  'ENERC',
  'PROTCNT',
  'FAT',
  'CHOCDF',
  'FIBTG',
  'CA',
  'FE',
  'ZN',
  'VITC',
  'VITA',
  'FOL',
  'VITB12',
];

export default function Settings() {
  const { enqueueSnackbar } = useSnackbar();
  const { role } = useAuth();
  const { refresh, resetDemoData } = useData();

  const [settings, setSettings] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [profile, setProfile] = useState('adultFemale');

  const canManage = can(role, 'manage_settings');
  const canReset = can(role, 'reset_demo_data');

  const load = useCallback(async () => {
    setLoading(true);
    const [settingsRes, stateRes] = await Promise.all([
      api.getSettings(),
      api.getFullState(),
    ]);
    if (settingsRes.error) {
      enqueueSnackbar(settingsRes.error.message, { variant: 'error' });
    } else {
      setSettings(JSON.parse(JSON.stringify(settingsRes.data)));
    }
    if (!stateRes.error) setMeta(stateRes.data?.meta || null);
    setLoading(false);
  }, [enqueueSnackbar]);

  useEffect(() => {
    load();
  }, [load]);

  const updateAppField = (key, value) => {
    setSettings((s) => ({
      ...s,
      app: { ...(s.app || {}), [key]: value },
    }));
  };

  const updateRda = (code, value) => {
    const num = value === '' ? '' : Number(value);
    setSettings((s) => ({
      ...s,
      dietaryRecommendations: {
        ...(s.dietaryRecommendations || {}),
        [profile]: {
          ...(s.dietaryRecommendations?.[profile] || {}),
          [code]: num,
        },
      },
    }));
  };

  const handleSave = async () => {
    if (!canManage) return;
    setSaving(true);
    const res = await api.updateSettings(settings);
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    setSettings(res.data);
    enqueueSnackbar('Settings saved', { variant: 'success' });
    if (typeof refresh === 'function') await refresh();
  };

  const handleReset = async () => {
    if (typeof resetDemoData === 'function') resetDemoData();
    setResetOpen(false);
    enqueueSnackbar('Demo data reset to seed', { variant: 'success' });
    await load();
    if (typeof refresh === 'function') await refresh();
    window.setTimeout(() => window.location.reload(), 400);
  };

  if (!canManage && !canReset) {
    return <Alert severity="warning">Settings require administrator access.</Alert>;
  }

  if (loading || !settings) {
    return <Alert severity="info">Loading settings…</Alert>;
  }

  const rdaMap = settings.dietaryRecommendations?.[profile] || {};

  return (
    <Box>
      <PageHeader
        title="Settings"
        subtitle="Application config and recommendation (RDA) samples"
        backFallback="/dashboard"
        actions={
          canManage ? (
            <Button
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={handleSave}
              disabled={saving}
            >
              Save settings
            </Button>
          ) : null
        }
      />

      <Stack spacing={3}>
        <Box>
          <Typography variant="h6" mb={1}>
            Application
          </Typography>
          <Stack spacing={2} maxWidth={480}>
            <TextField
              label="App name"
              value={settings.app?.appName || ''}
              onChange={(e) => updateAppField('appName', e.target.value)}
              disabled={!canManage}
              fullWidth
            />
            <TextField
              label="Locale"
              value={settings.app?.locale || ''}
              onChange={(e) => updateAppField('locale', e.target.value)}
              disabled={!canManage}
              fullWidth
            />
            <TextField
              label="Reference version"
              value={settings.app?.referenceVersion || ''}
              onChange={(e) => updateAppField('referenceVersion', e.target.value)}
              disabled={!canManage}
              fullWidth
            />
          </Stack>
        </Box>

        <Box>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            mb={1}
          >
            <Typography variant="h6">Sample RDA recommendations</Typography>
            <TextField
              select
              size="small"
              label="Profile"
              value={profile}
              onChange={(e) => setProfile(e.target.value)}
              SelectProps={{ native: true }}
              sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
            >
              <option value="adultFemale">Adult female</option>
              <option value="adultMale">Adult male</option>
              <option value="child">Child</option>
            </TextField>
          </Stack>
          <Typography variant="caption" color="text.secondary" display="block" mb={1}>
            {settings.dietaryRecommendations?.disclaimer}
          </Typography>
          <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 400 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell align="right">Value</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {RDA_CODES.map((code) => (
                  <TableRow key={code}>
                    <TableCell>{code}</TableCell>
                    <TableCell align="right">
                      <TextField
                        size="small"
                        type="number"
                        value={rdaMap[code] ?? ''}
                        onChange={(e) => updateRda(code, e.target.value)}
                        disabled={!canManage}
                        sx={{ width: 120 }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {canReset && (
          <Box>
            <Typography variant="h6" mb={1}>
              Seed data
            </Typography>
            <Button
              color="error"
              variant="outlined"
              startIcon={<RestartAltIcon />}
              onClick={() => setResetOpen(true)}
            >
              Reset seed data
            </Button>
          </Box>
        )}
      </Stack>

      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Reset seed data?</DialogTitle>
        <DialogContent>
          <Typography sx={{ overflowWrap: 'anywhere' }}>
            This clears localStorage and reloads the seed dataset. Current session and
            unsaved edits will be lost.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetOpen(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleReset}>
            Confirm reset
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
