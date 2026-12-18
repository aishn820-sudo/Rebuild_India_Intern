import { useEffect, useState } from 'react';
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Divider,
  Flex,
  Heading,
  HStack,
  Link,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  useDisclosure,
  useToast,
  VStack
} from '@chakra-ui/react';
import { ArrowLeft, Download, Edit, ExternalLink, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';

export default function ActivityDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef();

  const [activity, setActivity] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/activities/${id}`)
      .then((res) => {
        setActivity(res.activity);
        setHistory(res.history || []);
      })
      .catch((err) => {
        toast({ title: err.message, status: 'error' });
        navigate(-1);
      })
      .finally(() => setLoading(false));
  }, [id, navigate, toast]);

  const handleDelete = async () => {
    try {
      await api.delete(`/activities/${id}`);
      toast({ title: 'Activity deleted', status: 'success' });
      navigate('/work-log');
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, status: 'error' });
    } finally {
      onClose();
    }
  };

  if (loading) return <Skeleton h="360px" borderRadius="xl" />;
  if (!activity) return null;

  let refLinks = [];
  if (activity.referenceLinks) {
    try {
      const parsed = JSON.parse(activity.referenceLinks);
      refLinks = Array.isArray(parsed) ? parsed : [activity.referenceLinks];
    } catch {
      refLinks = [activity.referenceLinks];
    }
  }

  const canModify = user?.role === 'DIRECTOR' || user?.id === activity.internId;

  return (
    <Stack spacing={5} maxW="960px" mx="auto">
      <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
        <Button leftIcon={<ArrowLeft size={16} />} variant="ghost" size="sm" onClick={() => navigate(-1)}>
          Back
        </Button>
        {canModify && (
          <HStack spacing={2}>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Edit size={15} />}
              onClick={() => navigate(`/activities/${id}/edit`)}
            >
              Edit
            </Button>
            <Button size="sm" colorScheme="red" variant="outline" leftIcon={<Trash2 size={15} />} onClick={onOpen}>
              Delete
            </Button>
          </HStack>
        )}
      </Flex>

      <Card>
        <CardHeader borderBottom="1px solid" borderColor="gray.100">
          <Flex justify="space-between" align="flex-start" gap={4} flexWrap="wrap">
            <Box>
              <Text fontSize="xs" fontWeight="600" color="gray.500">
                {formatDate(activity.activityDate)} • {activity.responsibility?.name}
              </Text>
              <Heading size="md" color="navy.700" mt={1}>
                {activity.taskTitle}
              </Heading>
              <Text fontSize="xs" color="gray.500" mt={1}>
                Logged by {activity.intern?.name} • Time Spent: {activity.timeSpentHours} hrs
                {activity.project ? ` • Project: ${activity.project.name}` : ''}
              </Text>
            </Box>
            <StatusBadge status={activity.status} />
          </Flex>
        </CardHeader>

        <CardBody>
          <Stack spacing={5}>
            <Box>
              <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase">
                Detailed Description
              </Text>
              <Text fontSize="sm" color="gray.800" mt={1} whiteSpace="pre-wrap">
                {activity.detailedDescription}
              </Text>
            </Box>

            <Box>
              <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase">
                Work Performed
              </Text>
              <Text fontSize="sm" color="gray.800" mt={1} whiteSpace="pre-wrap">
                {activity.workPerformed}
              </Text>
            </Box>

            {activity.deliverableOutput && (
              <Box>
                <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase">
                  Deliverable / Output
                </Text>
                <Text fontSize="sm" color="gray.800" mt={1}>
                  {activity.deliverableOutput}
                </Text>
              </Box>
            )}

            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
              {activity.learningTakeaways && (
                <Box p={3} bg="gray.50" borderRadius="lg">
                  <Text fontSize="xs" fontWeight="700" color="navy.700">Learning / Takeaways</Text>
                  <Text fontSize="xs" color="gray.700" mt={1}>{activity.learningTakeaways}</Text>
                </Box>
              )}
              {activity.challengesFaced && (
                <Box p={3} bg="orange.50" borderRadius="lg">
                  <Text fontSize="xs" fontWeight="700" color="orange.700">Challenges Faced</Text>
                  <Text fontSize="xs" color="gray.700" mt={1}>{activity.challengesFaced}</Text>
                </Box>
              )}
              {activity.nextSteps && (
                <Box p={3} bg="blue.50" borderRadius="lg">
                  <Text fontSize="xs" fontWeight="700" color="blue.700">Next Steps</Text>
                  <Text fontSize="xs" color="gray.700" mt={1}>{activity.nextSteps}</Text>
                </Box>
              )}
            </SimpleGrid>

            {refLinks.length > 0 && (
              <Box>
                <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase" mb={1}>
                  Reference Links
                </Text>
                <VStack align="flex-start" spacing={1}>
                  {refLinks.map((lnk, idx) => (
                    <Link key={idx} href={lnk} isExternal fontSize="sm" color="blue.600" display="flex" alignItems="center" gap={1}>
                      {lnk} <ExternalLink size={13} />
                    </Link>
                  ))}
                </VStack>
              </Box>
            )}

            {activity.attachments?.length > 0 && (
              <Box>
                <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase" mb={2}>
                  Attachments
                </Text>
                <HStack spacing={2} flexWrap="wrap">
                  {activity.attachments.map((att) => (
                    <Button
                      key={att.id}
                      size="xs"
                      variant="outline"
                      leftIcon={<Download size={13} />}
                      onClick={() => api.download(`/attachments/${att.id}/download`, att.originalName)}
                    >
                      {att.originalName}
                    </Button>
                  ))}
                </HStack>
              </Box>
            )}

            <Divider />
            <Flex justify="space-between" fontSize="xs" color="gray.500" flexWrap="wrap" gap={2}>
              <Text>Created: {new Date(activity.createdAt).toLocaleString('en-IN')}</Text>
              <Text>Last Updated: {new Date(activity.updatedAt).toLocaleString('en-IN')}</Text>
            </Flex>
          </Stack>
        </CardBody>
      </Card>

      {/* Edit History */}
      {history.length > 0 && (
        <Card>
          <CardHeader pb={2}>
            <Heading size="xs" color="navy.700">Activity Audit History</Heading>
          </CardHeader>
          <CardBody pt={2}>
            <VStack align="stretch" spacing={2}>
              {history.map((h) => (
                <Flex key={h.id} justify="space-between" fontSize="xs" color="gray.600" py={1} borderBottom="1px solid" borderColor="gray.100">
                  <Text>{h.summary} — by {h.user?.name || 'System'}</Text>
                  <Text color="gray.400">{new Date(h.createdAt).toLocaleString('en-IN')}</Text>
                </Flex>
              ))}
            </VStack>
          </CardBody>
        </Card>
      )}

      {/* Delete Confirmation */}
      <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={onClose}>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="md" fontWeight="bold">Delete Activity</AlertDialogHeader>
            <AlertDialogBody fontSize="sm">
              Are you sure you want to delete &quot;{activity.taskTitle}&quot;? This action cannot be undone.
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} variant="ghost" onClick={onClose}>Cancel</Button>
              <Button colorScheme="red" onClick={handleDelete} ml={3}>Delete</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Stack>
  );
}
