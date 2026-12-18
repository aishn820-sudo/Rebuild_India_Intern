import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  Stack,
  Text,
  useToast,
  VStack
} from '@chakra-ui/react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);

  const load = () => {
    api
      .get('/notifications')
      .then((res) => setNotifications(res.notifications || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all', {});
      load();
      toast({ title: 'All notifications marked as read', status: 'success' });
    } catch {
      // ignore
    }
  };

  const openNotification = async (n) => {
    if (!n.isRead) {
      await api.patch(`/notifications/${n.id}/read`, {}).catch(() => {});
    }
    if (n.link) navigate(n.link);
    else load();
  };

  return (
    <Stack spacing={5} maxW="900px" mx="auto">
      <Flex justify="space-between" align="center">
        <Box>
          <Heading size="md" color="navy.700">Notifications</Heading>
          <Text fontSize="sm" color="gray.600">Updates on reviews, deliverables, activities, and projects.</Text>
        </Box>
        {notifications.some((n) => !n.isRead) && (
          <Button size="sm" variant="outline" leftIcon={<CheckCheck size={15} />} onClick={markAllRead}>
            Mark All Read
          </Button>
        )}
      </Flex>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications about Director feedback, deliverable reviews, and project updates will appear here."
        />
      ) : (
        <VStack align="stretch" spacing={3}>
          {notifications.map((n) => (
            <Card
              key={n.id}
              bg={n.isRead ? 'white' : 'blue.50'}
              cursor="pointer"
              _hover={{ shadow: 'sm' }}
              onClick={() => openNotification(n)}
            >
              <CardBody py={3.5}>
                <Flex justify="space-between" align="flex-start" gap={3}>
                  <Box>
                    <Flex align="center" gap={2}>
                      <Text fontSize="sm" fontWeight="700" color="navy.700">{n.title}</Text>
                      {!n.isRead && <Badge colorScheme="blue" fontSize="10px">New</Badge>}
                    </Flex>
                    <Text fontSize="sm" color="gray.700" mt={0.5}>{n.message}</Text>
                  </Box>
                  <Text fontSize="xs" color="gray.400" whiteSpace="nowrap">
                    {formatDate(n.createdAt)}
                  </Text>
                </Flex>
              </CardBody>
            </Card>
          ))}
        </VStack>
      )}
    </Stack>
  );
}
