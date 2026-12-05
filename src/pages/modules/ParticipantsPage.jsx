import { useParams } from 'react-router-dom';
import { Box, Paper, Typography, Chip, Stack } from '@mui/material';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage, { StatusChip } from '../../components/common/ResourceTablePage.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';

export function ParticipantsListPage() {
  const { participants } = useData();
  return (
    <ResourceTablePage
      title="Participants"
      subtitle="Study participants linked to projects"
      rows={participants}
      idKey="participantId"
      searchKeys={['participantId', 'name', 'projectId', 'sex', 'status']}
      detailPath={(r) => `/participants/${r.participantId}`}
      columns={[
        { key: 'participantId', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'projectId', label: 'Project' },
        { key: 'sex', label: 'Sex' },
        { key: 'age', label: 'Age' },
        { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
      ]}
    />
  );
}

export function ParticipantDetailPage() {
  const { id } = useParams();
  const { participants, recalls, projects } = useData();
  const participant = participants.find((p) => p.participantId === id);

  if (!participant) {
    return <EmptyState title="Participant not found" description={`No participant ${id}`} />;
  }

  const project = projects.find((p) => p.id === participant.projectId);
  const relatedRecalls = recalls.filter((r) => r.participantId === id);

  return (
    <Box>
      <PageHeader
        title={participant.name || participant.participantId}
        subtitle={`${participant.participantId} · ${project?.name || participant.projectId}`}
        breadcrumbs={[
          { label: 'Home', to: '/dashboard' },
          { label: 'Participants', to: '/participants' },
          { label: participant.name || participant.participantId },
        ]}
      />
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        <StatusChip value={participant.status} />
        <Chip size="small" label={`${participant.sex || '—'} · ${participant.age ?? '—'} yrs`} variant="outlined" />
        <Chip size="small" label={`${relatedRecalls.length} recalls`} variant="outlined" />
      </Stack>
      <Paper sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Metadata: {JSON.stringify(participant.metadata || {})}
        </Typography>
      </Paper>
    </Box>
  );
}
