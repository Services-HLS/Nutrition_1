import { useCallback, useEffect, useMemo, useState } from 'react';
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
  TextField,
  Typography,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import * as api from '../../services/api.js';
import { can } from '../../utils/permissions.js';
import { formatDate } from '../../utils/formatters.js';
import BackButton from '../../components/common/BackButton.jsx';


export default function Approvals() {
  const { enqueueSnackbar } = useSnackbar();
  const { currentUser, role } = useAuth();
  const { refresh } = useData();

  const [approvals, setApprovals] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [actionTarget, setActionTarget] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const canApprove = can(role, 'approve_foods');

  const load = useCallback(async () => {
    setLoading(true);
    const [aprRes, userRes] = await Promise.all([api.getApprovals(), api.getUsers()]);
    if (aprRes.error) enqueueSnackbar(aprRes.error.message, { variant: 'error' });
    else setApprovals(aprRes.data || []);
    if (!userRes.error) setUsers(userRes.data || []);
    setLoading(false);
  }, [enqueueSnackbar]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return approvals;
    return approvals.filter((a) => a.status === statusFilter);
  }, [approvals, statusFilter]);

  const userName = (id) => users.find((u) => u.id === id)?.name || id || '—';

  const runAction = async () => {
    if (!actionTarget) return;
    setSaving(true);
    let res;
    if (actionTarget.mode === 'approve') {
      res = await api.approveFood(actionTarget.approval.approvalId);
    } else if (actionTarget.mode === 'changes') {
      res = await api.requestApprovalChanges(actionTarget.approval.approvalId, notes.trim());
    } else {
      res = await api.rejectFood(actionTarget.approval.approvalId, notes.trim());
    }
    setSaving(false);
    if (res.error) {
      enqueueSnackbar(res.error.message, { variant: 'error' });
      return;
    }
    const msg =
      actionTarget.mode === 'approve'
        ? 'Approved'
        : actionTarget.mode === 'changes'
          ? 'Changes requested'
          : 'Proposal rejected';
    enqueueSnackbar(msg, { variant: 'success' });
    setActionTarget(null);
    setNotes('');
    await load();
    if (typeof refresh === 'function') await refresh();
  };

  if (!canApprove) {
    return (
      <Alert severity="warning">Only admins can approve or reject food proposals.</Alert>
    );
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
            Approvals
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Review new foods and recipe-publish requests; approve, reject, or request changes
          </Typography>
        </Box>
        <FormControl
          size="small"
          sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
        >
          <InputLabel>Status</InputLabel>
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="changes_requested">Changes requested</MenuItem>
            <MenuItem value="approved">Approved</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {loading ? (
        <Alert severity="info">Loading approvals…</Alert>
      ) : filtered.length === 0 ? (
        <Alert severity="info">No approvals in this status.</Alert>
      ) : (
        <TableContainer className="table-scroll" sx={{ overflowX: 'auto', maxWidth: '100%' }}>
          <Table size="small" sx={{ minWidth: 920 }}>
            <TableHead>
              <TableRow>
                <TableCell>Item</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Proposed by</TableCell>
                <TableCell>Submitted</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Notes / reason</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((a) => (
                <TableRow key={a.approvalId} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600} component="div">
                      {a.payload?.name || '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" component="div">
                      {a.payload?.code}
                      {a.payload?.recipeId ? ` · ${a.payload.recipeId}` : ''}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={a.type === 'publish_recipe' ? 'Recipe publish' : 'New food'}
                    />
                  </TableCell>
                  <TableCell>{userName(a.proposedBy)}</TableCell>
                  <TableCell>{formatDate(a.submittedAt, { timeStyle: 'short' })}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={a.status}
                      color={
                        a.status === 'approved'
                          ? 'success'
                          : a.status === 'rejected'
                            ? 'error'
                            : a.status === 'changes_requested'
                              ? 'info'
                              : 'warning'
                      }
                    />
                  </TableCell>
                  <TableCell className="gi-cell-wrap">
                    {a.requestChangesNote || a.reason || a.notes || '—'}
                  </TableCell>
                  <TableCell align="right">
                    {a.status === 'pending' || a.status === 'changes_requested' ? (
                      <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="nowrap">
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          onClick={() => {
                            setNotes('');
                            setActionTarget({ mode: 'approve', approval: a });
                          }}
                        >
                          Approve
                        </Button>
                        {a.status === 'pending' && (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => {
                              setNotes('');
                              setActionTarget({ mode: 'changes', approval: a });
                            }}
                          >
                            Request changes
                          </Button>
                        )}
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={() => {
                            setNotes('');
                            setActionTarget({ mode: 'reject', approval: a });
                          }}
                        >
                          Reject
                        </Button>
                      </Stack>
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        {a.resolvedAt
                          ? `Resolved ${formatDate(a.resolvedAt, { timeStyle: 'short' })}`
                          : '—'}
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={!!actionTarget} onClose={() => setActionTarget(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          {actionTarget?.mode === 'approve'
            ? 'Approve?'
            : actionTarget?.mode === 'changes'
              ? 'Request changes?'
              : 'Reject proposal?'}
        </DialogTitle>
        <DialogContent>
          <Typography mb={2}>
            {actionTarget?.approval?.payload?.name} (
            {actionTarget?.approval?.payload?.code})
            {actionTarget?.approval?.type === 'publish_recipe'
              ? ' — will publish recipe into the reference food bank'
              : ''}
          </Typography>
          <TextField
            label={
              actionTarget?.mode === 'approve'
                ? 'Notes (optional)'
                : actionTarget?.mode === 'changes'
                  ? 'What should be changed?'
                  : 'Rejection reason'
            }
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            fullWidth
            multiline
            minRows={2}
            required={actionTarget?.mode !== 'approve'}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            color={
              actionTarget?.mode === 'approve'
                ? 'success'
                : actionTarget?.mode === 'changes'
                  ? 'primary'
                  : 'error'
            }
            onClick={runAction}
            disabled={
              saving ||
              ((actionTarget?.mode === 'reject' || actionTarget?.mode === 'changes') &&
                !notes.trim())
            }
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
