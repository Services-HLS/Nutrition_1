import { useParams, useNavigate } from 'react-router-dom';
import { Box, Button, Paper, Typography, Chip, Stack } from '@mui/material';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage, { StatusChip } from '../../components/common/ResourceTablePage.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatDate } from '../../utils/formatters.js';

export function RecallsListPage() {
  const { recalls } = useData();
  return (
    <ResourceTablePage
      title="Dietary Recalls"
      subtitle="24-hour recall records"
      rows={recalls}
      idKey="recallId"
      searchKeys={['recallId', 'participantId', 'projectId', 'status']}
      detailPath={(r) => `/recalls/${r.recallId}`}
      columns={[
        { key: 'recallId', label: 'Recall' },
        { key: 'participantId', label: 'Participant' },
        { key: 'projectId', label: 'Project' },
        { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
        { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
      ]}
    />
  );
}

export function RecallDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { recalls, foodEntries, foods } = useData();
  const recall = recalls.find((r) => r.recallId === id);

  if (!recall) {
    return <EmptyState title="Recall not found" description={`No recall ${id}`} />;
  }

  const entries = foodEntries.filter((e) => e.recallId === id);
  const foodName = (fid) => foods.find((f) => f.foodId === fid)?.name || fid;

  return (
    <Box>
      <PageHeader
        title={recall.recallId}
        subtitle={`${recall.participantId} · ${formatDate(recall.date)}`}
        breadcrumbs={[
          { label: 'Home', to: '/dashboard' },
          { label: 'Dietary Recalls', to: '/recalls' },
          { label: recall.recallId },
        ]}
        actions={
          <Button variant="contained" onClick={() => navigate(`/food-entry/${recall.recallId}`)}>
            Open food entry
          </Button>
        }
      />
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        <StatusChip value={recall.status} />
        <Chip size="small" label={`${entries.length} food entries`} variant="outlined" />
      </Stack>
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          Food entries
        </Typography>
        {entries.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No entries yet
          </Typography>
        ) : (
          entries.map((e) => (
            <Stack
              key={e.entryId}
              direction="row"
              justifyContent="space-between"
              sx={{ py: 1, borderBottom: '1px solid', borderColor: 'divider' }}
            >
              <Typography variant="body2">
                {e.meal}: {foodName(e.foodId)}
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {e.grams} g
              </Typography>
            </Stack>
          ))
        )}
      </Paper>
    </Box>
  );
}
