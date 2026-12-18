import { Center, Spinner } from '@chakra-ui/react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Center minH="100vh" bg="#F4F6F9">
        <Spinner size="lg" color="navy.700" thickness="3px" />
      </Center>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'DIRECTOR' ? '/director' : '/dashboard'} replace />;
  }

  return children;
}
