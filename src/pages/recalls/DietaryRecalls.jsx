import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const STATUS_COLOR = {
  draft: 'warning',
  complete: 'success',
  archived: 'default',
};

export default function DietaryRecalls() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { enqueueSnackbar } = useSnackbar();
  const { role } = useAuth();
  const {
    recalls = [],
    projects = [],
    participants = [],
    createRecall,
    deleteRecall,
  } = useData();
  const canManage = can(role, 'manage_recalls');

  const [projectId, setProjectId] = useState(searchParams.get('projectId') || 'all');

  useEffect(() => {
    const fromQuery = searchParams.get('projectId');
    if (fromQuery) setProjectId(fromQuery);
  }, [searchParams]);
  const [participantId, setParticipantId] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    projectId: '',
    participantId: '',
    date: new Date().toISOString().slice(0, 10),
    sequence: 1,
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const projectName = useMemo(() => {
    const map = {};
    for (const p of projects) map[p.id] = p.name;
    return map;
  }, [projects]);

  const participantName = useMemo(() => {
    const map = {};
    for (const p of participants) map[p.participantId] = p.name;
    return map;
  }, [participants]);

  const filteredParticipants = useMemo(() => {
    const pid = createOpen ? form.projectId : projectId;
    if (!pid || pid === 'all') return participants;
    if (createOpen && !form.projectId) return participants.filter((p) => !p.projectId);
    return participants.filter((p) => p.projectId === pid);
  }, [participants, projectId, form.projectId, createOpen]);

  const rows = useMemo(() => {
    return [...recalls]
      .filter((r) => (projectId === 'all' ? true : r.projectId === projectId))
      .filter((r) => (participantId === 'all' ? true : r.participantId === participantId))
      .filter((r) => {
        if (dateFrom && r.date < dateFrom) return false;
        if (dateTo && r.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [recalls, projectId, participantId, dateFrom, dateTo]);

  const pageRows = rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const openCreate = () => {
    const defaultProject = projectId !== 'all' ? projectId : projects[0]?.id || '';
    setForm({
      projectId: defaultProject,
      participantId: '',
      date: new Date().toISOString().slice(0, 10),
      sequence: 1,
    });
    setCreateOpen(true);
  };

  const handleCreate = async () => {
    if (!form.participantId || !form.date) {
      enqueueSnackbar('Participant and date are required', { variant: 'error' });
      return;
    }
    setSaving(true);
    try {
      const res = await createRecall({
        projectId: form.projectId || null,
        participantId: form.participantId,
        date: form.date,
        sequence: Number(form.sequence) || 1,
        status: 'draft',
      });
      if (res.error) {
        enqueueSnackbar(res.error.message || 'Create failed', { variant: 'error' });
      } else {
        enqueueSnackbar('Recall created', { variant: 'success' });
        setCreateOpen(false);
        navigate(`/recalls/${res.data.recallId}/entry`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await deleteRecall(deleteTarget.recallId);
      if (res.error) {
        enqueueSnackbar(res.error.message || 'Delete failed', { variant: 'error' });
      } else {
        enqueueSnackbar('Recall deleted', { variant: 'success' });
        setDeleteTarget(null);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title="Dietary Recalls"
        subtitle="24-hour recall records by project and participant"
        actions={
          canManage ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              Create recall
            </Button>
          ) : null
        }
      />

      <Paper variant="outlined" sx={{ mb: 2, p: { xs: 1.5, sm: 2 } }}>
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
        >
          <FormControl
            size="small"
            sx={{ minWidth: { xs: 0, sm: 200 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel id="prj-f">Project</InputLabel>
            <Select
              labelId="prj-f"
              label="Project"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setParticipantId('all');
                setPage(0);
              }}
            >
              <MenuItem value="all">All projects</MenuItem>
              {projects.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel id="part-f">Participant</InputLabel>
            <Select
              labelId="part-f"
              label="Participant"
              value={participantId}
              onChange={(e) => {
                setParticipantId(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All participants</MenuItem>
              {(projectId === 'all'
                ? participants
                : participants.filter((p) => p.projectId === projectId)
              ).map((p) => (
                <MenuItem key={p.participantId} value={p.participantId}>
                  {p.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            size="small"
            type="date"
            label="From"
            InputLabelProps={{ shrink: true }}
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: { xs: 0, sm: 150 }, width: { xs: '100%', sm: 'auto' } }}
          />
          <TextField
            size="small"
            type="date"
            label="To"
            InputLabelProps={{ shrink: true }}
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: { xs: 0, sm: 150 }, width: { xs: '100%', sm: 'auto' } }}
          />
        </Stack>
      </Paper>

      <TableContainer className="table-scroll" component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Recall ID</TableCell>
              <TableCell>Project</TableCell>
              <TableCell>Participant</TableCell>
              <TableCell>Date</TableCell>
              <TableCell align="right">Seq</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7}>
                  <Typography color="text.secondary" align="center" py={3}>
                    No recalls match your filters.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {pageRows.map((r) => (
              <TableRow key={r.recallId} hover>
                <TableCell>{r.recallId}</TableCell>
                <TableCell>{projectName[r.projectId] || r.projectId}</TableCell>
                <TableCell>{participantName[r.participantId] || r.participantId}</TableCell>
                <TableCell>{formatDate(r.date)}</TableCell>
                <TableCell align="right">{r.sequence}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={r.status}
                    color={STATUS_COLOR[r.status] || 'default'}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell align="right">
                  <IconButton
                    size="small"
                    aria-label="View"
                    onClick={() => navigate(`/recalls/${r.recallId}`)}
                  >
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                  {canManage && (
                    <>
                      <IconButton
                        size="small"
                        aria-label="Enter foods"
                        onClick={() => navigate(`/recalls/${r.recallId}/entry`)}
                      >
                        <RestaurantIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        aria-label="Edit entry"
                        onClick={() => navigate(`/recalls/${r.recallId}/entry`)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        aria-label="Delete"
                        onClick={() => setDeleteTarget(r)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={rows.length}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25]}
        />
      </TableContainer>

      <Dialog open={createOpen} onClose={() => !saving && setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create dietary recall</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth>
              <InputLabel id="c-prj">Project (optional)</InputLabel>
              <Select
                labelId="c-prj"
                label="Project (optional)"
                value={form.projectId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, projectId: e.target.value, participantId: '' }))
                }
              >
                <MenuItem value="">Individual (no project)</MenuItem>
                {projects.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth required>
              <InputLabel id="c-part">Subject / Participant *</InputLabel>
              <Select
                labelId="c-part"
                label="Subject / Participant *"
                value={form.participantId}
                onChange={(e) => setForm((f) => ({ ...f, participantId: e.target.value }))}
              >
                {filteredParticipants.map((p) => (
                  <MenuItem key={p.participantId} value={p.participantId}>
                    {p.name} ({p.participantId})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Recall date"
              type="date"
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
            <TextField
              label="Sequence"
              type="number"
              fullWidth
              value={form.sequence}
              onChange={(e) => setForm((f) => ({ ...f, sequence: e.target.value }))}
              helperText="Day number in a multi-day recall series"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCreateOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleCreate} disabled={saving}>
            Create & enter foods
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete recall?"
        message={`Delete ${deleteTarget?.recallId || ''} and its food entries?`}
        confirmLabel="Delete"
        confirmColor="error"
        loading={saving}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
