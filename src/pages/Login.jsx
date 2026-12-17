import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import AnalyticsOutlinedIcon from '@mui/icons-material/AnalyticsOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import SpaOutlinedIcon from '@mui/icons-material/SpaOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import EngineeringOutlinedIcon from '@mui/icons-material/EngineeringOutlined';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingBlock from '../components/common/LoadingBlock.jsx';
import { DEMO_PASSWORD, ROLE_META } from '../utils/permissions.js';

const DEMO_ACCOUNTS = [
  {
    role: ROLE_META.admin.shortLabel,
    roleTitle: ROLE_META.admin.title,
    email: ROLE_META.admin.email,
    name: 'System Administrator',
    description: 'Users, settings, approve foods, reference DB',
    icon: AdminPanelSettingsOutlinedIcon,
    accent: 'purple',
  },
  {
    role: ROLE_META.researcher.shortLabel,
    roleTitle: ROLE_META.researcher.title,
    email: ROLE_META.researcher.email,
    name: 'Priya Sharma',
    description: 'Projects, participants, import, analysis, exports',
    icon: ScienceOutlinedIcon,
    accent: 'green',
  },
  {
    role: ROLE_META.operator.shortLabel,
    roleTitle: ROLE_META.operator.title,
    email: ROLE_META.operator.email,
    name: 'Ravi Kumar',
    description: 'Enter/import records, review & export assigned work',
    icon: EngineeringOutlinedIcon,
    accent: 'split',
  },
];

const FEATURES = [
  { icon: RestaurantOutlinedIcon, label: 'Food composition data bank', hint: 'Search foods & nutrients' },
  { icon: AssignmentOutlinedIcon, label: '24-hour dietary recall entry', hint: 'Meal-wise intake capture' },
  { icon: AnalyticsOutlinedIcon, label: 'Nutrient & food-group analysis', hint: 'Scores, adequacy, exports' },
];

export default function Login() {
  const { login, isAuthenticated, booting } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { enqueueSnackbar } = useSnackbar();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);

  const from = location.state?.from || '/dashboard';

  useEffect(() => {
    document.title = 'Sign in · TGI Nutrient Lab';
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveFeature((i) => (i + 1) % FEATURES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  if (booting) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <LoadingBlock label="Preparing sign-in…" minHeight="100vh" />
      </Box>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await login(email.trim(), password);
      if (!result.ok) {
        setError(result.error?.message || 'Login failed');
        return;
      }
      enqueueSnackbar(`Welcome, ${result.user.name}`, { variant: 'success' });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (accountEmail) => {
    setEmail(accountEmail);
    setPassword(DEMO_PASSWORD);
    setError('');
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        bgcolor: 'background.default',
      }}
    >
      <Box
        sx={{
          flex: { md: '1.05 1 0' },
          px: { xs: 2.5, sm: 3, md: 6 },
          py: { xs: 3.5, sm: 4, md: 6 },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          minHeight: { xs: 240, md: '100vh' },
          background: 'linear-gradient(160deg, #1C0F2C 0%, #2F1848 48%, #422467 100%)',
          color: '#fff',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 18% 20%, rgba(255,255,255,0.14) 0, transparent 34%), radial-gradient(circle at 88% 78%, rgba(127,172,235,0.22) 0, transparent 40%)',
          }}
        />
        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 520 }}>
          <Box sx={{ mb: 3.5 }}>
            <Box
              component="img"
              src="/tgi-header-logo.svg"
              alt="The George Institute for Global Health"
              sx={{ height: { xs: 36, sm: 44 }, width: 'auto', maxWidth: '100%', objectFit: 'contain', display: 'block' }}
            />
            <Typography
              sx={{
                mt: 1,
                fontFamily: '"Sora", sans-serif',
                fontWeight: 800,
                fontSize: { xs: '1rem', sm: '1.1rem' },
                lineHeight: 1.2,
              }}
            >
              TGI Nutrient Lab
            </Typography>
          </Box>

          <Typography
            component="h1"
            sx={{
              fontFamily: '"Sora", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.75rem', md: '2.35rem' },
              lineHeight: 1.15,
              mb: 1.25,
              letterSpacing: '-0.03em',
            }}
          >
            Dietary assessment
            <br />
            built for research teams
          </Typography>
          <Typography sx={{ fontSize: { xs: '0.95rem', md: '1rem' }, lineHeight: 1.55, opacity: 0.94, mb: 3, maxWidth: 440 }}>
            Capture recalls, map foods, and review nutrient adequacy in one interactive workspace.
          </Typography>

          <Stack spacing={1.25} sx={{ display: { xs: 'none', sm: 'flex' } }}>
            {FEATURES.map(({ icon: Icon, label, hint }, index) => (
              <Box
                key={label}
                className={`gi-feature-tile${activeFeature === index ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveFeature(index)}
              >
                <span className="gi-feature-icon">
                  <Icon sx={{ fontSize: 22 }} />
                </span>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: '0.92rem' }}>{label}</Typography>
                  <Typography sx={{ fontSize: '0.75rem', opacity: 0.88 }}>{hint}</Typography>
                </Box>
                {activeFeature === index && (
                  <SpaOutlinedIcon sx={{ fontSize: 18, opacity: 0.9, flexShrink: 0 }} />
                )}
              </Box>
            ))}
          </Stack>
        </Box>
      </Box>

      <Box
        sx={{
          flex: { md: '0.95 1 0' },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 2, sm: 3, md: 5 },
          py: { xs: 3, md: 5 },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 460 }}>
          <Box
            sx={{
              bgcolor: '#fff',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 3.5,
              overflow: 'hidden',
              boxShadow: '0 12px 32px rgba(28,20,40,0.08)',
            }}
          >
            <Box
              sx={{
                bgcolor: 'primary.main',
                color: '#fff',
                px: 2.5,
                py: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <LockOutlinedIcon fontSize="small" />
              <Typography sx={{ fontWeight: 800 }}>Sign in</Typography>
            </Box>

            <Box sx={{ p: { xs: 2.25, sm: 3 } }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.25 }}>
                Tap a sample account to fill credentials. Password:{' '}
                <Box component="span" sx={{ fontWeight: 800, color: 'secondary.dark' }}>
                  {DEMO_PASSWORD}
                </Box>
              </Typography>

              <Box component="form" onSubmit={handleSubmit} noValidate>
                <Stack spacing={1.75}>
                  {error && (
                    <Alert severity="error" onClose={() => setError('')}>
                      {error}
                    </Alert>
                  )}
                  <TextField
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    fullWidth
                    autoComplete="username"
                  />
                  <TextField
                    label="Password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    fullWidth
                    autoComplete="current-password"
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    disabled={submitting || !email || !password}
                    fullWidth
                    sx={{ py: 1.15, fontWeight: 800 }}
                  >
                    {submitting ? <CircularProgress size={22} color="inherit" /> : 'Sign in'}
                  </Button>
                </Stack>
              </Box>

              <Typography variant="subtitle2" sx={{ mt: 3, mb: 1.25, color: 'primary.dark' }}>
                Sample accounts
              </Typography>
              <Stack spacing={1}>
                {DEMO_ACCOUNTS.map((acct) => {
                  const Icon = acct.icon;
                  const selected = email === acct.email;
                  return (
                    <Box
                      key={acct.email}
                      component="button"
                      type="button"
                      className="gi-account-card"
                      onClick={() => fillDemo(acct.email)}
                      sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: { xs: 'stretch', sm: 'center' },
                        gap: 1.25,
                        width: '100%',
                        textAlign: 'left',
                        cursor: 'pointer',
                        borderRadius: 2.5,
                        border: '1px solid',
                        borderColor: selected ? 'secondary.main' : 'divider',
                        bgcolor: selected ? 'success.light' : '#fff',
                        px: 1.5,
                        py: 1.2,
                        fontFamily: 'inherit',
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1.25}
                        alignItems="center"
                        sx={{ minWidth: 0, flex: 1 }}
                      >
                        <span className="gi-account-icon">
                          <Icon sx={{ fontSize: 20 }} />
                        </span>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography sx={{ fontWeight: 800, fontSize: '0.88rem' }}>{acct.name}</Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {acct.roleTitle}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ overflowWrap: 'anywhere' }}>
                            {acct.email}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'secondary.dark', fontWeight: 650 }}>
                            {acct.description}
                          </Typography>
                        </Box>
                      </Stack>
                      <Box
                        sx={{
                          flexShrink: 0,
                          alignSelf: { xs: 'flex-start', sm: 'center' },
                          ml: { xs: 5.5, sm: 0 },
                          px: 1.1,
                          py: 0.4,
                          borderRadius: 999,
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          color: '#fff',
                          bgcolor:
                            acct.accent === 'green'
                              ? 'secondary.main'
                              : acct.accent === 'split'
                                ? 'secondary.dark'
                                : 'primary.main',
                        }}
                      >
                        {acct.role}
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
