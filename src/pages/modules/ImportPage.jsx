import { Alert, Box, Paper, Typography } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';

export default function ImportPage() {
  return (
    <Box>
      <PageHeader
        title="Bulk Import"
        subtitle="Import participants, recalls, or food entries from CSV/Excel"
      />
      <Paper sx={{ p: 3 }}>
        <Alert severity="info" sx={{ mb: 2 }}>
          Import workflows will use the existing importExport service. UI upload is scaffolded for
          the next iteration.
        </Alert>
        <Typography variant="body2" color="text.secondary">
          Supported targets (planned): participants, dietary recalls, food entries, and recipe
          ingredients. Demo data can already be reset from Settings.
        </Typography>
      </Paper>
    </Box>
  );
}
