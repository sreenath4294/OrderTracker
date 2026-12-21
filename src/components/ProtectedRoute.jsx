import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { canAccess } from '../utils/access';
import LoadingScreen from './LoadingScreen';

/**
 * Requires a signed-in, active staff member.
 * If roles is given, the user's role must be in it; otherwise they are sent to the dashboard.
 */
export default function ProtectedRoute({ roles, children }) {
  const { status, profile } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingScreen />;

  if (status !== 'ready') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !canAccess(profile.role, roles)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
