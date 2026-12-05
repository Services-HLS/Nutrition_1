import { useState } from 'react';
import {
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { useData } from '../../context/DataContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import { can } from '../../utils/permissions.js';

export default function SettingsPage() {
  const { settings, updateSettings, resetDemoData, meta } = useData();
  const { role, logout } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [appName, setAppName] = useState(settings?.app?.appName || '');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = async () => {
    const res = await updateSettings({ app: { appName } });
    if (res.error) enqueueSnackbar(res.error.message, { variant: 'error' });
    else enqueueSnackbar('Settings saved', { variant: 'success' });
  };

  const handleReset = async () => {
    resetDemoData();
    setConfirmReset(false);
    enqueueSnackbar('Demo data reset. Please sign in again.', { variant: 'info' });
    await logout();
  };

  return (
    <Box>
      <PageHeader title="Settings" subtitle="Application configuration" />
      <Stack spacing={2}>
        <Paper sx={{ p: 2.5 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Application
          </Typography>
          <Stack spacing={2} maxWidth={480}>
            <TextField
              label="App name"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              disabled={!can(role, 'manage_settings')}
            />
            <TextField
              label="Reference version"
              value={meta?.referenceVersion || settings?.app?.referenceVersion || ''}
              InputProps={{ readOnly: true }}
            />
            <TextField
              label="Locale"
              value={settings?.app?.locale || 'en-IN'}
              InputProps={{ readOnly: true }}
            />
            {can(role, 'manage_settings') && (
              <Button variant="contained" onClick={handleSave} sx={{ alignSelf: 'flex-start' }}>
                Save
              </Button>
            )}
          </Stack>
        </Paper>

        <Paper sx={{ p: 2.5 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Dietary recommendations
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {settings?.dietaryRecommendations?.disclaimer}
          </Typography>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Diet diversity
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {settings?.dietDiversity?.disclaimer}
          </Typography>
        </Paper>

        {can(role, 'reset_demo_data') && (
          <Paper sx={{ p: 2.5, borderColor: 'error.light' }}>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Reset seed data
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Clears localStorage and reloads the seed dataset. You will be signed out.
            </Typography>
            <Button color="error" variant="outlined" onClick={() => setConfirmReset(true)}>
              Reset to seed
            </Button>
          </Paper>
        )}
      </Stack>

      <ConfirmDialog
        open={confirmReset}
        title="Reset seed data?"
        message="This will wipe all local changes and restore the seed dataset."
        confirmLabel="Reset"
        confirmColor="error"
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
      />
    </Box>
  );
}
