import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({ requiredRole, children }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role?.toLowerCase() !== requiredRole.toLowerCase()) {
    if (user.role?.toLowerCase() === 'customer') {
      return <Navigate to="/customer/dashboard" replace />;
    }
    if (user.role?.toLowerCase() === 'owner') {
      return <Navigate to="/owner/dashboard" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return children;
}

