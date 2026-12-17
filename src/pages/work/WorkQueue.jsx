import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Chip,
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
import { useSnackbar } from 'notistack';
import * as api from '../../services/api.js';
import { WIP_STATUSES } from '../../data/workflowConstants.js';
import DietCalPanel from '../../components/common/DietCalPanel';
import BackButton from '../../components/common/BackButton.jsx';


export default function WorkQueue() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [data, setData] = useState({ items: [], summary: {} });
  const [statusFilter, setStatusFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api.getWorkQueue();
    if (res.error) enqueueSnackbar(res.error.message, { variant: 'error' });
    else setData(res.data || { items: [], summary: {} });
    setLoading(false);
  }, [enqueueSnackbar]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return (data.items || []).filter((item) => {
      if (statusFilter !== 'all' && item.wipStatus !== statusFilter) return false;
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      return true;
    });
  }, [data.items, statusFilter, kindFilter]);

  const statusMeta = (id) => WIP_STATUSES.find((s) => s.id === id) || { label: id, color: 'default' };

  const summary = data.summary || {};

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <BackButton fallback="/dashboard" />
      </Stack>
      <Typography variant="h4" component="h1" gutterBottom>
        Work queue
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Monitor drafts, incomplete recalls, flagged participants, and pending approvals after reference changes.
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          mb: 3,
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(3, minmax(0, 1fr))',
            md: 'repeat(4, minmax(0, 1fr))',
            lg: 'repeat(7, minmax(0, 1fr))',
          },
        }}
      >
        {[
          ['Total', summary.total],
          ['Draft', summary.draft],
          ['In progress', summary.in_progress],
          ['Needs review', summary.needs_review],
          ['Blocked', summary.blocked],
          ['Missing ≥2 meals', summary.missingMinMeals],
          ['Flagged recalc', summary.flaggedForRecalc],
        ].map(([label, value]) => (
          <Box
            key={label}
            sx={{
              px: 1.5,
              py: 1,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
              minWidth: 0,
              minHeight: 68,
              bgcolor: '#fff',
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="h6">{loading ? '…' : value ?? 0}</Typography>
          </Box>
        ))}
      </Box>

      <DietCalPanel title="Open work">
        <Stack
          className="gi-toolbar"
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          mb={2}
        >
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel>WIP status</InputLabel>
            <Select
              label="WIP status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              {WIP_STATUSES.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 160 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel>Kind</InputLabel>
            <Select
              label="Kind"
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="recall">Recalls</MenuItem>
              <MenuItem value="food_list">Food lists</MenuItem>
              <MenuItem value="participant_flag">Participant flags</MenuItem>
              <MenuItem value="approval">Approvals</MenuItem>
            </Select>
          </FormControl>
        </Stack>

        <TableContainer className="table-scroll">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Kind</TableCell>
                <TableCell>ID / Name</TableCell>
                <TableCell>Detail</TableCell>
                <TableCell>WIP</TableCell>
                <TableCell>Flags</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((item) => {
                const meta = statusMeta(item.wipStatus);
                return (
                  <TableRow
                    key={`${item.kind}-${item.id}`}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => item.link && navigate(item.link)}
                  >
                    <TableCell>{item.kind}</TableCell>
                    <TableCell>
                      {item.name || item.participantName || item.id}
                    </TableCell>
                    <TableCell>
                      {item.kind === 'recall'
                        ? `${item.date || '—'} · ${item.entryCount || 0} entries · ${item.mealCount || 0} meals`
                        : item.kind === 'food_list'
                          ? `${item.itemCount || 0} items`
                          : item.type || item.status || '—'}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={meta.label} color={meta.color} />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap">
                        {item.needsRecalculation && (
                          <Chip size="small" color="warning" label="Recalc" />
                        )}
                        {item.flaggedParticipant && (
                          <Chip size="small" color="error" label="Version flag" />
                        )}
                        {item.minMealsMet === false && item.status !== 'complete' && (
                          <Chip size="small" color="warning" label="< 2 meals" />
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!filtered.length && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Typography variant="body2" color="text.secondary">
                      {loading ? 'Loading…' : 'Queue is empty for this filter.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </DietCalPanel>
    </Box>
  );
}
