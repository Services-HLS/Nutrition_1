import { useParams } from 'react-router-dom';
import { Box, Paper, Typography, Chip, Stack } from '@mui/material';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import ResourceTablePage, { StatusChip } from '../../components/common/ResourceTablePage.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatDate } from '../../utils/formatters.js';

export function ProjectsListPage() {
  const { role, currentUser } = useAuth();
  const { projects } = useData();

  const rows =
    role === 'admin'
      ? projects
      : projects.filter(
          (p) =>
            p.ownerId === currentUser?.id ||
            (p.assignedUsers || []).includes(currentUser?.id)
        );

  return (
    <ResourceTablePage
      title={role === 'operator' ? 'Assigned Projects' : 'Projects'}
      subtitle="Study and field projects"
      rows={rows}
      idKey="id"
      searchKeys={['id', 'name', 'status']}
      detailPath={(r) => `/projects/${r.id}`}
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
        { key: 'ownerId', label: 'Owner' },
        { key: 'createdAt', label: 'Created', render: (r) => formatDate(r.createdAt) },
      ]}
    />
  );
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const { projects, participants, recalls } = useData();
  const project = projects.find((p) => p.id === id);

  if (!project) {
    return <EmptyState title="Project not found" description={`No project with id ${id}`} />;
  }

  const projectParticipants = participants.filter((p) => p.projectId === id);
  const projectRecalls = recalls.filter((r) => r.projectId === id);

  return (
    <Box>
      <PageHeader
        title={project.name}
        subtitle={project.id}
        breadcrumbs={[
          { label: 'Home', to: '/dashboard' },
          { label: 'Projects', to: '/projects' },
          { label: project.name },
        ]}
      />
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        <StatusChip value={project.status} />
        <Chip size="small" label={`${projectParticipants.length} participants`} variant="outlined" />
        <Chip size="small" label={`${projectRecalls.length} recalls`} variant="outlined" />
      </Stack>
      <Paper sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary">
          {project.description || 'No description'}
        </Typography>
        <Typography variant="caption" display="block" sx={{ mt: 2 }}>
          Assigned users: {(project.assignedUsers || []).join(', ') || '—'}
        </Typography>
      </Paper>
    </Box>
  );
}
