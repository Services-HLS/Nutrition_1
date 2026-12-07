import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Chip,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import ApprovalOutlinedIcon from '@mui/icons-material/ApprovalOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PlaylistAddCheckOutlinedIcon from '@mui/icons-material/PlaylistAddCheckOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import ListAltOutlinedIcon from '@mui/icons-material/ListAltOutlined';
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import StatCard from '../components/common/StatCard.jsx';
import LoadingBlock from '../components/common/LoadingBlock.jsx';
import DietCalPanel from '../components/common/DietCalPanel.jsx';
import { formatDate } from '../utils/formatters.js';
import { getRoleMeta } from '../utils/permissions.js';
import * as api from '../services/api.js';

const CHART_COLORS = ['#6F2789', '#1F7A4D', '#422467', '#3D9A68', '#7FACEB', '#A8D5BC'];

const QUICK_ACTIONS = {
  admin: [
    { label: 'Pending Approvals', path: '/approvals', icon: ApprovalOutlinedIcon },
    { label: 'Work Queue', path: '/work-queue', icon: WorkOutlineOutlinedIcon },
    { label: 'Reference Foods', path: '/foods', icon: RestaurantOutlinedIcon },
    { label: 'Start Evaluation', path: '/evaluation', icon: PlaylistAddCheckOutlinedIcon },
    { label: 'Settings', path: '/settings', icon: SettingsOutlinedIcon },
  ],
  researcher: [
    { label: 'Start Evaluation', path: '/evaluation', icon: PlaylistAddCheckOutlinedIcon },
    { label: 'Projects', path: '/projects', icon: FolderOutlinedIcon },
    { label: 'Food Lists', path: '/food-lists', icon: ListAltOutlinedIcon },
    { label: 'Work Queue', path: '/work-queue', icon: WorkOutlineOutlinedIcon },
    { label: 'Nutrient Analysis', path: '/analysis/nutrients', icon: ShowChartOutlinedIcon },
    { label: 'Exports', path: '/exports', icon: FileDownloadOutlinedIcon },
  ],
  operator: [
    { label: 'Start Evaluation', path: '/evaluation', icon: PlaylistAddCheckOutlinedIcon },
    { label: 'Food Entry', path: '/food-entry', icon: EditNoteOutlinedIcon },
    { label: 'Work Queue', path: '/work-queue', icon: WorkOutlineOutlinedIcon },
    { label: 'Food Lists', path: '/food-lists', icon: ListAltOutlinedIcon },
    { label: 'Bulk Import', path: '/import', icon: UploadFileOutlinedIcon },
  ],
};

export default function Dashboard() {
  const { currentUser, role } = useAuth();
  const {
    foods,
    foodGroups,
    auditLogs,
    notifications,
    recalls,
    projects,
  } = useData();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Dashboard · TGI Nutrient Lab';
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const res = await api.getDashboardStats(role, currentUser?.id);
      if (!cancelled && res.data) setStats(res.data);
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [role, currentUser?.id]);

  const nutrientOverview = useMemo(() => {
    const codes = ['ENERC', 'PROTCNT', 'FAT', 'CHOCDF', 'FIBTG', 'CA', 'FE'];
    return codes.map((code) => {
      let sum = 0;
      let count = 0;
      for (const food of foods || []) {
        const cell = food.nutrients?.[code];
        if (cell && !cell.missing && cell.value != null) {
          sum += Number(cell.value);
          count += 1;
        }
      }
      const nutrient = (foods?.length && foods[0]) || null;
      void nutrient;
      return {
        code,
        name: code,
        avg: count ? Number((sum / count).toFixed(1)) : 0,
      };
    });
  }, [foods]);

  const groupDistribution = useMemo(() => {
    const counts = {};
    for (const food of foods || []) {
      const gid = food.foodGroupId || 'unknown';
      counts[gid] = (counts[gid] || 0) + 1;
    }
    return (foodGroups || [])
      .map((g) => ({
        name: g.name.replace(' & ', ' / '),
        value: counts[g.id] || 0,
      }))
      .filter((d) => d.value > 0)
      .slice(0, 8);
  }, [foods, foodGroups]);

  const recentActivity = useMemo(
    () => (auditLogs || []).slice(0, 8),
    [auditLogs]
  );

  const recentRecalls = useMemo(
    () => (recalls || []).slice(0, 5),
    [recalls]
  );

  if (loading && !stats) {
    return <LoadingBlock label="Loading dashboard…" />;
  }

  const actions = QUICK_ACTIONS[role] || QUICK_ACTIONS.operator;
  const roleMeta = getRoleMeta(role);

  return (
    <Box>
      <DietCalPanel
        title={`${roleMeta?.title || 'Dashboard'} workspace`}
        sx={{ mb: 2.5 }}
        collapsible
        defaultExpanded
      >
        <Typography variant="h5" sx={{ color: 'primary.dark', fontWeight: 800, mb: 0.5 }}>
          Welcome, {currentUser?.name || 'User'}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Signed in as <strong>{roleMeta?.title || role}</strong>
          {' · '}
          {currentUser?.email}
          {' · '}Ref {stats?.referenceVersion || '—'}
        </Typography>

        <Box
          sx={{
            mb: 2.5,
            width: '100%',
            minWidth: 0,
            display: 'grid',
            gap: 1,
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(3, minmax(0, 1fr))',
            },
          }}
        >
          {actions.map((a) => {
            const Icon = a.icon;
            return (
              <Box
                key={a.path}
                component="button"
                type="button"
                className="gi-quick-chip"
                onClick={() => navigate(a.path)}
                sx={{
                  width: '100%',
                  maxWidth: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <span className="gi-quick-icon">
                  <Icon sx={{ fontSize: 16 }} />
                </span>
                {a.label}
              </Box>
            );
          })}
        </Box>

        <Typography variant="subtitle2" color="primary.dark" sx={{ mb: 1, fontWeight: 700 }}>
          Your responsibilities
        </Typography>
        <Box
          component="ul"
          sx={{
            m: 0,
            pl: 2.25,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 0.5,
            color: 'text.secondary',
          }}
        >
          {(roleMeta?.responsibilities || []).map((item) => (
            <Typography component="li" variant="body2" key={item} sx={{ overflowWrap: 'anywhere' }}>
              {item}
            </Typography>
          ))}
        </Box>
      </DietCalPanel>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {(role === 'admin' || role === 'researcher' || role === 'operator') && (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
            <StatCard
              title={role === 'operator' ? 'Assigned projects' : 'Projects'}
              value={stats?.projectCount ?? projects.length}
              subtitle={`${stats?.activeProjectCount ?? 0} active`}
              icon={<FolderOutlinedIcon />}
              accent="#6F2789"
              onClick={() => navigate('/projects')}
            />
          </Grid>
        )}
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="Participants"
            value={stats?.participantCount ?? 0}
            icon={<PersonOutlinedIcon />}
            accent="#422467"
            onClick={() => navigate('/participants')}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="Recalls"
            value={stats?.recallCount ?? 0}
            subtitle={`${stats?.completeRecallCount ?? 0} complete`}
            icon={<AssignmentOutlinedIcon />}
            accent="#1F7A4D"
            onClick={() => navigate('/recalls')}
          />
        </Grid>
        {(role === 'admin' || role === 'researcher') && (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
            <StatCard
              title="Foods"
              value={stats?.foodCount ?? foods.length}
              icon={<RestaurantOutlinedIcon />}
              accent="#3D9A68"
              onClick={() => navigate('/foods')}
            />
          </Grid>
        )}
        {role === 'admin' && (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
            <StatCard
              title="Approvals"
              value={stats?.pendingApprovalCount ?? 0}
              subtitle="Pending"
              icon={<ApprovalOutlinedIcon />}
              accent="#C47A0A"
              onClick={() => navigate('/approvals')}
            />
          </Grid>
        )}
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <StatCard
            title="Unread"
            value={stats?.unreadNotificationCount ?? 0}
            icon={<NotificationsOutlinedIcon />}
            accent="#26153B"
            onClick={() => navigate('/notifications')}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 3, width: '100%', minWidth: 0 }}>
        <Grid size={{ xs: 12, md: 7 }} sx={{ minWidth: 0, maxWidth: '100%' }}>
          <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, height: { xs: 'auto', md: 340 }, minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}>
            <Typography variant="h6" sx={{ mb: 2, overflowWrap: 'anywhere' }}>
              Average nutrient density (per 100 g)
            </Typography>
            <Box sx={{ width: '100%', height: { xs: 240, sm: 260 }, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nutrientOverview} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={36} />
                  <Tooltip />
                  <Bar dataKey="avg" name="Avg value" radius={[4, 4, 0, 0]}>
                    {nutrientOverview.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, height: { xs: 'auto', md: 340 }, minWidth: 0 }}>
            <Typography variant="h6" sx={{ mb: 2, overflowWrap: 'anywhere' }}>
              Foods by group
            </Typography>
            <Box sx={{ width: '100%', height: { xs: 240, sm: 260 }, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={groupDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {groupDistribution.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Recent activity
            </Typography>
            <TableContainer className="table-scroll">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>When</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Entity</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentActivity.map((log) => (
                    <TableRow key={log.logId}>
                      <TableCell>{formatDate(log.at, { dateStyle: 'medium', timeStyle: 'short' })}</TableCell>
                      <TableCell>
                        <Chip size="small" label={log.action} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        {log.entityType}
                        {log.entityId ? ` · ${log.entityId}` : ''}
                      </TableCell>
                    </TableRow>
                  ))}
                  {recentActivity.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3}>No recent activity</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Recent recalls
            </Typography>
            <TableContainer className="table-scroll">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Recall</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentRecalls.map((r) => (
                    <TableRow
                      key={r.recallId}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/recalls/${r.recallId}`)}
                    >
                      <TableCell>{r.recallId}</TableCell>
                      <TableCell>{formatDate(r.date)}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={r.status}
                          color={r.status === 'complete' ? 'success' : 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  {recentRecalls.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3}>No recalls</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Typography variant="subtitle2" sx={{ mt: 2.5, mb: 1 }} color="text.secondary">
              Notifications
            </Typography>
            <Stack spacing={1}>
              {(notifications || []).slice(0, 3).map((n) => (
                <Paper
                  key={n.id}
                  variant="outlined"
                  sx={{ p: 1.5, bgcolor: n.read ? 'transparent' : 'info.light' }}
                >
                  <Typography variant="subtitle2">{n.title}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {n.message}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
