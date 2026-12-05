import { useMemo, useState } from 'react';
import {
  Box,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import PageHeader from './PageHeader.jsx';
import EmptyState from './EmptyState.jsx';

/**
 * Generic list page for module stubs.
 * @param {{
 *   title: string,
 *   subtitle?: string,
 *   rows: object[],
 *   columns: Array<{ key: string, label: string, render?: (row: object) => React.ReactNode }>,
 *   searchKeys?: string[],
 *   detailPath?: (row: object) => string | null,
 *   idKey?: string,
 *   actions?: React.ReactNode,
 * }} props
 */
export default function ResourceTablePage({
  title,
  subtitle,
  rows = [],
  columns = [],
  searchKeys = [],
  detailPath,
  idKey,
  actions,
}) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const needle = q.toLowerCase();
    return rows.filter((row) => {
      const hay = searchKeys.length
        ? searchKeys.map((k) => row[k]).join(' ')
        : JSON.stringify(row);
      return String(hay).toLowerCase().includes(needle);
    });
  }, [rows, q, searchKeys]);

  return (
    <Box>
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, minWidth: 0, maxWidth: '100%' }}>
        <TextField
          placeholder="Search…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ mb: 2, width: '100%', maxWidth: { xs: '100%', sm: 360 }, minWidth: 0 }}
          fullWidth
        />
        {filtered.length === 0 ? (
          <EmptyState title={`No ${title.toLowerCase()}`} description="Nothing matches this view." />
        ) : (
          <TableContainer className="table-scroll" sx={{ maxWidth: '100%' }}>
            <Table size="small" sx={{ minWidth: 480 }}>
              <TableHead>
                <TableRow>
                  {columns.map((col) => (
                    <TableCell key={col.key}>{col.label}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((row, idx) => {
                  const key = (idKey && row[idKey]) || row.id || idx;
                  const path = detailPath?.(row);
                  return (
                    <TableRow
                      key={key}
                      hover={Boolean(path)}
                      sx={{ cursor: path ? 'pointer' : 'default' }}
                      onClick={() => path && navigate(path)}
                    >
                      {columns.map((col) => (
                        <TableCell key={col.key}>
                          {col.render ? col.render(row) : String(row[col.key] ?? '—')}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
          Showing {filtered.length} of {rows.length}
        </Typography>
      </Paper>
    </Box>
  );
}

export function StatusChip({ value }) {
  if (!value) return '—';
  const color =
    value === 'active' || value === 'approved' || value === 'complete'
      ? 'success'
      : value === 'pending' || value === 'draft'
        ? 'warning'
        : value === 'rejected' || value === 'inactive'
          ? 'error'
          : 'default';
  return <Chip size="small" label={value} color={color} variant="outlined" />;
}
