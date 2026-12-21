import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingScreen from './LoadingScreen';

// For the login and password reset pages: signed-in users are sent into the app.
export default function PublicOnlyRoute({ children }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingScreen />;

  if (status === 'ready') {
    const target = location.state?.from?.pathname || '/';
    return <Navigate to={target} replace />;
  }

  return children;
}
