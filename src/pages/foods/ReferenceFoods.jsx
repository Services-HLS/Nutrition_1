import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { can } from '../../utils/permissions';
import EditIcon from '@mui/icons-material/Edit';
import DietCalPanel, { ActionTile } from '../../components/common/DietCalPanel';
import FoodFormDialog from './FoodFormDialog';

function descendingComparator(a, b, orderBy) {
  const av = a[orderBy] ?? '';
  const bv = b[orderBy] ?? '';
  if (bv < av) return -1;
  if (bv > av) return 1;
  return 0;
}

function getComparator(order, orderBy) {
  return order === 'desc'
    ? (a, b) => descendingComparator(a, b, orderBy)
    : (a, b) => -descendingComparator(a, b, orderBy);
}

export default function ReferenceFoods() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const { foods = [], foodGroups = [], meta = {} } = useData();
  const canManage = can(role, 'manage_foods');
  const canPropose = can(role, 'propose_foods') || canManage;

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderBy, setOrderBy] = useState('name');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [formOpen, setFormOpen] = useState(false);

  const groupName = useMemo(() => {
    const map = {};
    for (const g of foodGroups) map[g.id] = g.name;
    return map;
  }, [foodGroups]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const mapped = foods.map((f) => ({
      ...f,
      foodGroupName: groupName[f.foodGroupId] || f.foodGroupId || '—',
      aliasesText: (f.aliases || []).join(', '),
    }));
    return mapped
      .filter((f) => (groupFilter === 'all' ? true : f.foodGroupId === groupFilter))
      .filter((f) => (statusFilter === 'all' ? true : f.status === statusFilter))
      .filter((f) => {
        if (!q) return true;
        return [f.name, f.code, f.aliasesText, f.source, f.foodGroupName]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort(getComparator(order, orderBy));
  }, [foods, groupName, search, groupFilter, statusFilter, order, orderBy]);

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const pageRows = rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <DietCalPanel
        title={`Food Items · Version ${meta.referenceVersion || '—'}`}
        sx={{ mb: 2 }}
        showBack
        backFallback="/dashboard"
      >
        <Box
          sx={{
            mb: 2,
            display: 'grid',
            gap: 1.25,
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            width: '100%',
            minWidth: 0,
          }}
        >
          {canPropose && (
            <ActionTile
              label={canManage ? 'Add Food Item' : 'Propose Food Item'}
              icon={<AddIcon sx={{ fontSize: 28, color: 'primary.main' }} />}
              onClick={() => setFormOpen(true)}
            />
          )}
          <ActionTile
            label="Edit Food Item"
            icon={<EditIcon sx={{ fontSize: 28, color: '#E67E22' }} />}
            onClick={() =>
              pageRows[0]
                ? navigate(`/foods/${pageRows[0].foodId}`)
                : null
            }
            disabled={!pageRows.length}
          />
        </Box>

        <Toolbar
          className="gi-toolbar"
          sx={{ gap: 2, flexWrap: 'wrap', px: 0, py: 0, mb: 1.5, minHeight: 'auto' }}
        >
          <TextField
            size="small"
            placeholder="Search name, code, alias…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 220 }, flex: 1, width: { xs: '100%', sm: 'auto' } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 180 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel id="fg-filter">Food group</InputLabel>
            <Select
              labelId="fg-filter"
              label="Food group"
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All groups</MenuItem>
              {foodGroups.map((g) => (
                <MenuItem key={g.id} value={g.id}>
                  {g.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            fullWidth
            sx={{ minWidth: { xs: 0, sm: 140 }, width: { xs: '100%', sm: 'auto' } }}
          >
            <InputLabel id="st-filter">Status</InputLabel>
            <Select
              labelId="st-filter"
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="draft">Draft</MenuItem>
            </Select>
          </FormControl>
        </Toolbar>

        <TableContainer
          className="table-scroll"
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sortDirection={orderBy === 'code' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'code'}
                    direction={orderBy === 'code' ? order : 'asc'}
                    onClick={() => handleSort('code')}
                  >
                    Food Code
                  </TableSortLabel>
                </TableCell>
                <TableCell sortDirection={orderBy === 'name' ? order : false}>
                  <TableSortLabel
                    active={orderBy === 'name'}
                    direction={orderBy === 'name' ? order : 'asc'}
                    onClick={() => handleSort('name')}
                  >
                    Food Item
                  </TableSortLabel>
                </TableCell>
              <TableCell>Aliases</TableCell>
              <TableCell sortDirection={orderBy === 'foodGroupName' ? order : false}>
                <TableSortLabel
                  active={orderBy === 'foodGroupName'}
                  direction={orderBy === 'foodGroupName' ? order : 'asc'}
                  onClick={() => handleSort('foodGroupName')}
                >
                  Food Group
                </TableSortLabel>
              </TableCell>
              <TableCell>Source</TableCell>
              <TableCell>Description</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Typography color="text.secondary" align="center" py={3}>
                    No foods match your filters.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {pageRows.map((row) => (
              <TableRow
                key={row.foodId}
                hover
                sx={{ cursor: 'pointer' }}
                onClick={() => navigate(`/foods/${row.foodId}`)}
              >
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {row.code}
                  </Typography>
                </TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell sx={{ maxWidth: 200 }}>
                  <Typography variant="body2" noWrap title={row.aliasesText}>
                    {row.aliasesText || '—'}
                  </Typography>
                </TableCell>
                <TableCell>{row.foodGroupName}</TableCell>
                <TableCell>
                  <Chip size="small" label={row.source || '—'} variant="outlined" />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="primary.main" sx={{ textDecoration: 'underline' }}>
                    Click to view details
                  </Typography>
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
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </TableContainer>
      </DietCalPanel>

      <FoodFormDialog open={formOpen} onClose={() => setFormOpen(false)} />
    </Box>
  );
}
