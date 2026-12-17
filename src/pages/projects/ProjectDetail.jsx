import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import ArchiveIcon from '@mui/icons-material/Archive';
import BackButton from '../../components/common/BackButton.jsx';
import RefreshIcon from '@mui/icons-material/Refresh';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import { formatDate } from '../../utils/formatters.js';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [project, setProject] = useState(null);
  const [users, setUsers] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [recalls, setRecalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teamDialog, setTeamDialog] = useState(false);
  const [assignedUsers, setAssignedUsers] = useState([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [recalcOpen, setRecalcOpen] = useState(false);
  const [includeCompleted, setIncludeCompleted] = useState(false);
  const [saving, setSaving] = useState(false);

  const canManage = can(role, 'manage_projects');
  const canRecalc = canManage || can(role, 'manage_versions');

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, userRes, partRes, recallRes] = await Promise.all([
      api.getProject(id),
      api.getUsers(),
      api.getParticipants({ projectId: id }),
      api.getRecalls({ projectId: id }),
    ]);
    if (projRes.error) {
      enqueueSnackbar(projRes.error.message, { variant: 'error' });
      setProject(null);
    } else {
      setProject(projRes.data);
      setAssignedUsers(projRes.data.assignedUsers || []);
    }
    if (!userRes.error) setUsers(userRes.data || []);
    if (!partRes.error) setParticipants(partRes.data || []);
    if (!recallRes.error) setRecalls(recallRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar, id]);

  useEffect(() => {
    load();
  }, [load]);

  const ownerName = useMemo(
    () => users.find((u) => u.id === project?.ownerId)?.name || project?.ownerId || '—',
    [users, project]
  );

  const teamMembers = useMemo(
    () =>
      (project?.assignedUsers || [])
        .map((uid) => users.find((u) => u.id === uid))
        .filter(Boolean),
    [project, users]
  );

  const flaggedParticipants = useMemo(
    () =>
      participants.filter((p) => p.flaggedAfterVersionChange || p.needsRecalculation).length,
    [participants]
  );
  const flaggedRecalls = useMemo(
    () => recalls.filter((r) => r.needsRecalculation).length,
    [recalls]
  );

  const runProjectRecalculation = async () => {
    setSaving(true);
    const res = await api.recalculateWithHistory({
      projectId: id,
      includeCompleted,
      note: `Project manager recalculation for ${id}`,
    });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message || 'Recalculation failed', { variant: 'error' });
      return;
    }
    enqueueSnackbar(
      res.data?.message ||
        `Created ${res.data?.createdCount ?? 0} calculation snapshot(s)`,
      { variant: 'success' }
    );
    setRecalcOpen(false);
    if (typeof refresh === 'function') await refresh();
    await load();
  };

  const saveTeam = async () => {
    setSaving(true);
    const res = await api.updateProject(id, { assignedUsers });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Team updated', { variant: 'success' });
    setTeamDialog(false);
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  const archiveProject = async () => {
    setSaving(true);
    const res = await api.updateProject(id, { status: 'archived' });
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    enqueueSnackbar('Project archived', { variant: 'success' });
    setArchiveOpen(false);
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  if (loading) {
    return <Alert severity="info">Loading project…</Alert>;
  }

  if (!project) {
    return (
      <Alert
        severity="warning"
        action={
          <Button color="inherit" size="small" onClick={() => navigate('/projects')}>
            Back
          </Button>
        }
      >
        Project not found.
      </Alert>
    );
  }

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" mb={2}>
        <BackButton fallback="/projects" label="Back" />
      </Stack>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', md: 'flex-start' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            mb={0.5}
          >
            <Typography variant="h4" component="h1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              {project.name}
            </Typography>
            <Chip
              size="small"
              label={project.status}
              color={project.status === 'active' ? 'success' : 'default'}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {project.id} · Owner: {ownerName} · Created {formatDate(project.createdAt)}
          </Typography>
          <Typography variant="body1" mt={1}>
            {project.description || 'No description'}
          </Typography>
        </Box>
        <Stack
          direction="row"
          spacing={1}
          flexWrap="wrap"
          useFlexGap
          sx={{ width: { xs: '100%', md: 'auto' } }}
        >
          <Button
            component={RouterLink}
            to={`/participants?projectId=${project.id}`}
            variant="outlined"
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Participants
          </Button>
          <Button
            component={RouterLink}
            to={`/recalls?projectId=${project.id}`}
            variant="outlined"
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Recalls
          </Button>
          <Button
            component={RouterLink}
            to={`/baskets?projectId=${project.id}`}
            variant="outlined"
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Baskets
          </Button>
          <Button
            component={RouterLink}
            to={`/reports?projectId=${project.id}`}
            variant="outlined"
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Reports
          </Button>
          {canRecalc && (
            <Button
              variant="contained"
              color="secondary"
              startIcon={<RefreshIcon />}
              onClick={() => setRecalcOpen(true)}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Recalculate
            </Button>
          )}
          {canManage && project.status !== 'archived' && (
            <Button
              color="warning"
              startIcon={<ArchiveIcon />}
              onClick={() => setArchiveOpen(true)}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Archive
            </Button>
          )}
        </Stack>
      </Stack>

      {(flaggedParticipants > 0 || flaggedRecalls > 0) && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Master reference data may have changed. {flaggedParticipants} participant(s) and{' '}
          {flaggedRecalls} recall(s) are flagged. Decide whether recalculation is needed (completed
          results are never overwritten unless you explicitly include them).
        </Alert>
      )}

      <Stack spacing={3}>
        <Box>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1}
            mb={1}
          >
            <Typography variant="h6">Team members</Typography>
            {canManage && (
              <Button
                size="small"
                onClick={() => setTeamDialog(true)}
                sx={{ width: { xs: '100%', sm: 'auto' }, alignSelf: { xs: 'stretch', sm: 'auto' } }}
              >
                Manage team
              </Button>
            )}
          </Stack>
          {teamMembers.length === 0 ? (
            <Alert severity="info">No team members assigned.</Alert>
          ) : (
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 480 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {teamMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>{member.name}</TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>
                        <Chip size="small" label={member.role} />
                      </TableCell>
                      <TableCell>{member.status}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        <Box>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1}
            mb={1}
          >
            <Typography variant="h6">
              Participants ({participants.length})
            </Typography>
            <Button
              size="small"
              component={RouterLink}
              to={`/participants?projectId=${project.id}`}
              sx={{ width: { xs: '100%', sm: 'auto' }, alignSelf: { xs: 'stretch', sm: 'auto' } }}
            >
              View all
            </Button>
          </Stack>
          {participants.length === 0 ? (
            <Alert severity="info">No participants registered for this project.</Alert>
          ) : (
            <TableContainer className="table-scroll" sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 520 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>ID</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Age / Sex</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Recalls</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {participants.slice(0, 8).map((p) => {
                    const count = recalls.filter((r) => r.participantId === p.participantId)
                      .length;
                    return (
                      <TableRow
                        key={p.participantId}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/participants/${p.participantId}`)}
                      >
                        <TableCell>{p.participantId}</TableCell>
                        <TableCell>{p.name}</TableCell>
                        <TableCell>
                          {p.age} / {p.sex}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={p.status} />
                        </TableCell>
                        <TableCell>{count}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        <Box>
          <Typography variant="h6" mb={1}>
            Recalls summary
          </Typography>
          <Stack direction="row" spacing={2} flexWrap="wrap">
            <Chip label={`Total: ${recalls.length}`} />
            <Chip
              color="success"
              label={`Complete: ${recalls.filter((r) => r.status === 'complete').length}`}
            />
            <Chip
              color="warning"
              label={`Draft: ${recalls.filter((r) => r.status === 'draft').length}`}
            />
            {flaggedRecalls > 0 && (
              <Chip color="error" label={`Needs recalculation: ${flaggedRecalls}`} />
            )}
          </Stack>
        </Box>
      </Stack>

      <Dialog open={teamDialog} onClose={() => setTeamDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>Manage team</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel>Assigned users</InputLabel>
            <Select
              multiple
              label="Assigned users"
              value={assignedUsers}
              onChange={(e) => setAssignedUsers(e.target.value)}
              renderValue={(selected) =>
                selected
                  .map((uid) => users.find((u) => u.id === uid)?.name || uid)
                  .join(', ')
              }
            >
              {users.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTeamDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveTeam} disabled={saving}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={archiveOpen} onClose={() => setArchiveOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Archive project?</DialogTitle>
        <DialogContent>
          <Typography>
            Archive “{project.name}”? Assigned users will still see it as archived.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setArchiveOpen(false)}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={archiveProject} disabled={saving}>
            Archive
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={recalcOpen} onClose={() => !saving && setRecalcOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Recalculate project results?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Reference-data changes do not overwrite completed results automatically. Explicit
            recalculation creates new calculation snapshots and retains prior history.
          </Typography>
          <FormControlLabel
            control={
              <Checkbox
                checked={includeCompleted}
                onChange={(e) => setIncludeCompleted(e.target.checked)}
              />
            }
            label="Also create new calculation versions for completed recalls"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRecalcOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={runProjectRecalculation} disabled={saving}>
            {saving ? 'Working…' : 'Run recalculation'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
