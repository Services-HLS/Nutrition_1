import { Navigate, useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import { useAuth } from '../../context/AuthContext.jsx';
import LoadingBlock from '../common/LoadingBlock.jsx';
import AccessDenied from '../common/AccessDenied.jsx';

/**
 * @param {{
 *   children: React.ReactNode,
 *   roles?: string[],
 * }} props
 */
export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, role, booting } = useAuth();
  const location = useLocation();

  if (booting) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
        <LoadingBlock label="Restoring session…" minHeight="100vh" />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles?.length && role && !roles.includes(role)) {
    return <AccessDenied pathname={location.pathname} />;
  }

  return children;
}
