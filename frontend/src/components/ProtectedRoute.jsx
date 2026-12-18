import { Button, Center, Spinner, Text, VStack } from '@chakra-ui/react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, refreshUser } = useAuth();

  if (loading) {
    return (
      <Center minH="100vh">
        <VStack spacing={3}>
          <Spinner size="lg" color="#0D3B66" thickness="3px" />
          <Text fontSize="sm" color="gray.500">
            Loading workspace...
          </Text>
        </VStack>
      </Center>
    );
  }

  if (!user) {
    return (
      <Center minH="100vh">
        <VStack spacing={3}>
          <Text fontSize="sm" color="gray.500">
            Connecting to workspace server...
          </Text>
          <Button size="sm" onClick={refreshUser}>
            Retry
          </Button>
        </VStack>
      </Center>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'DIRECTOR' ? '/director' : '/dashboard'} replace />;
  }

  return children;
}
