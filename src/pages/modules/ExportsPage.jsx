import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import PageHeader from '../../components/common/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { downloadText } from '../../utils/formatters.js';
import { can } from '../../utils/permissions.js';

export default function ExportsPage() {
  const { role } = useAuth();
  const { foods, participants, recalls } = useData();
  const { enqueueSnackbar } = useSnackbar();
  const limited = role === 'operator';

  const exportJson = (filename, data) => {
    downloadText(JSON.stringify(data, null, 2), filename, 'application/json;charset=utf-8');
    enqueueSnackbar(`Exported ${filename}`, { variant: 'success' });
  };

  if (!can(role, 'export_data')) {
    return (
      <Box>
        <PageHeader title="Exports" />
        <Alert severity="warning">Your role does not have export permission.</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title="Exports"
        subtitle={limited ? 'Limited export set for operators' : 'Download datasets as JSON'}
      />
      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={1.5} direction={{ xs: 'column', sm: 'row' }} flexWrap="wrap" useFlexGap>
          <Button variant="contained" onClick={() => exportJson('foods.json', foods)}>
            Export foods
          </Button>
          <Button variant="outlined" onClick={() => exportJson('recalls.json', recalls)}>
            Export recalls
          </Button>
          {!limited && (
            <Button
              variant="outlined"
              onClick={() => exportJson('participants.json', participants)}
            >
              Export participants
            </Button>
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          CSV / Excel multi-sheet exports can be added via the importExport service.
        </Typography>
      </Paper>
    </Box>
  );
}
