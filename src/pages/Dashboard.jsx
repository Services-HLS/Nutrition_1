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
import ShowChartOutlinedIcon from '@mui/icons-material/ShowChartOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import ShoppingBasketOutlinedIcon from '@mui/icons-material/ShoppingBasketOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import StatCard from '../components/common/StatCard.jsx';
import LoadingBlock from '../components/common/LoadingBlock.jsx';
import DietCalPanel from '../components/common/DietCalPanel.jsx';
import DashboardTools from '../components/dashboard/DashboardTools.jsx';
import { formatDate } from '../utils/formatters.js';
import { getRoleMeta } from '../utils/permissions.js';
import { EVALUATION_WORKFLOWS } from '../data/workflowConstants.js';
import * as api from '../services/api.js';

const FREQUENT_TABS = {
  admin: [
    { label: 'Users', path: '/users', icon: ManageAccountsOutlinedIcon },
    { label: 'Recipes', path: '/recipes', icon: MenuBookOutlinedIcon },
    { label: 'Nutrient analysis', path: '/analysis/nutrients', icon: ShowChartOutlinedIcon },
    { label: 'Audit logs', path: '/audit-logs', icon: HistoryOutlinedIcon },
    { label: 'Notifications', path: '/notifications', icon: NotificationsOutlinedIcon },
  ],
  researcher: [
    { label: 'Participants', path: '/participants', icon: PersonAddAltOutlinedIcon },
    { label: 'Dietary recalls', path: '/recalls', icon: AssignmentOutlinedIcon },
    { label: 'Recipes', path: '/recipes', icon: MenuBookOutlinedIcon },
    { label: 'Food baskets', path: '/baskets', icon: ShoppingBasketOutlinedIcon },
    { label: 'Reports', path: '/reports', icon: AssessmentOutlinedIcon },
    { label: 'Notifications', path: '/notifications', icon: NotificationsOutlinedIcon },
  ],
  operator: [
    { label: 'Participants', path: '/participants', icon: PersonAddAltOutlinedIcon },
    { label: 'Dietary recalls', path: '/recalls', icon: AssignmentOutlinedIcon },
    { label: 'Nutrient analysis', path: '/analysis/nutrients', icon: ShowChartOutlinedIcon },
    { label: 'Recipes', path: '/recipes', icon: MenuBookOutlinedIcon },
    { label: 'Food baskets', path: '/baskets', icon: ShoppingBasketOutlinedIcon },
    { label: 'Reports', path: '/reports', icon: AssessmentOutlinedIcon },
  ],
};

export default function Dashboard() {
  const { currentUser, role } = useAuth();
  const { foods, auditLogs, notifications, projects } = useData();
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

  const recentActivity = useMemo(() => (auditLogs || []).slice(0, 8), [auditLogs]);

  if (loading && !stats) {
    return <LoadingBlock label="Loading dashboard…" />;
  }

  const tabs = FREQUENT_TABS[role] || FREQUENT_TABS.operator;
  const roleMeta = getRoleMeta(role);

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <DietCalPanel
        title="Workspace overview"
        sx={{ mb: 2.5 }}
        collapsible
        defaultExpanded={false}
        toggleOnHeader={false}
      >
        <Box
          sx={{
            mb: 2,
            p: { xs: 1.5, sm: 2 },
            borderRadius: 2,
            background: 'linear-gradient(135deg, #6f2789 0%, #422467 62%, #1f7a4d 140%)',
            color: '#fff',
          }}
        >
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: '.12em',
              textTransform: 'uppercase',
              opacity: 0.86,
            }}
          >
            {roleMeta?.title || 'Dashboard'}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.4, overflowWrap: 'anywhere', color: '#fff' }}>
            Welcome, {currentUser?.name || 'User'}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.95, mt: 0.5, overflowWrap: 'anywhere', color: '#fff' }}>
            {currentUser?.email}
            {' · '}Ref {stats?.referenceVersion || '—'}
          </Typography>
        </Box>

        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 750, color: 'primary.dark' }}>
          Frequent tabs
        </Typography>
        <Box
          sx={{
            mb: 2.5,
            width: '100%',
            minWidth: 0,
            display: 'grid',
            gap: 1,
            alignItems: 'stretch',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(3, minmax(0, 1fr))',
              lg: 'repeat(auto-fit, minmax(180px, 1fr))',
            },
          }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Box
                key={tab.path}
                component="button"
                type="button"
                className="gi-quick-chip"
                onClick={() => navigate(tab.path)}
                sx={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}
              >
                <span className="gi-quick-icon">
                  <Icon sx={{ fontSize: 16 }} />
                </span>
                {tab.label}
              </Box>
            );
          })}
        </Box>

        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 750, color: 'primary.dark' }}>
          Evaluation workflows
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gap: 1.5,
            alignItems: 'stretch',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: 'repeat(2, minmax(0, 1fr))',
              xl: 'repeat(4, minmax(0, 1fr))',
            },
          }}
        >
          {EVALUATION_WORKFLOWS.map((workflow, index) => (
            <Paper
              key={workflow.id}
              component="button"
              type="button"
              onClick={() => navigate(`/evaluation?workflow=${workflow.id}`)}
              sx={{
                p: { xs: 1.5, sm: 2 },
                minHeight: { xs: 0, md: 148 },
                height: '100%',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                border: '1.5px solid',
                borderColor: index % 2 === 0 ? 'rgba(111,39,137,0.28)' : 'rgba(31,122,77,0.32)',
                bgcolor: index % 2 === 0 ? '#f7f1fa' : '#eef8f2',
                borderRadius: 2,
                fontFamily: 'inherit',
                width: '100%',
                minWidth: 0,
                '&:hover': {
                  borderColor: index % 2 === 0 ? 'primary.main' : 'secondary.main',
                  boxShadow: '0 8px 18px rgba(66,36,103,0.1)',
                },
              }}
            >
              <Typography sx={{ color: 'primary.dark', fontWeight: 800, mb: 0.75, overflowWrap: 'anywhere' }}>
                {workflow.label}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                {workflow.description}
              </Typography>
            </Paper>
          ))}
        </Box>
      </DietCalPanel>

      <Grid container spacing={2} sx={{ mb: 3 }}>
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
        {(role === 'researcher' || role === 'operator') && (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
            <StatCard
              title="Analysis"
              value="Open"
              subtitle="Filter, then export"
              icon={<ShowChartOutlinedIcon />}
              accent="#1F7A4D"
              onClick={() => navigate('/analysis/nutrients')}
            />
          </Grid>
        )}
        {role !== 'admin' && (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
            <StatCard
              title="Exports"
              value="Open"
              icon={<FileDownloadOutlinedIcon />}
              accent="#422467"
              onClick={() => navigate('/exports')}
            />
          </Grid>
        )}
      </Grid>

      <DashboardTools />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }} sx={{ minWidth: 0 }}>
          <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, minWidth: 0 }}>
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
        <Grid size={{ xs: 12, md: 5 }} sx={{ minWidth: 0 }}>
          <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, minWidth: 0 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Notifications
            </Typography>
            <Stack spacing={1}>
              {(notifications || []).slice(0, 5).map((n) => (
                <Paper
                  key={n.id}
                  variant="outlined"
                  sx={{ p: 1.5, bgcolor: n.read ? 'transparent' : 'info.light' }}
                >
                  <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere' }}>
                    {n.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                    {n.message}
                  </Typography>
                </Paper>
              ))}
              {(notifications || []).length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No notifications
                </Typography>
              )}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
