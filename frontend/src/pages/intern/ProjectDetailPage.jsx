import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Heading,
  HStack,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  useToast,
  VStack
} from '@chakra-ui/react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/projects/${id}`)
      .then((res) => setProject(res.project))
      .catch((err) => {
        toast({ title: err.message, status: 'error' });
        navigate('/projects');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, toast]);

  if (loading) return <Skeleton h="360px" borderRadius="xl" />;
  if (!project) return null;

  return (
    <Stack spacing={5} maxW="1100px" mx="auto">
      <Flex justify="space-between" align="center">
        <Button leftIcon={<ArrowLeft size={16} />} variant="ghost" size="sm" onClick={() => navigate('/projects')}>
          Back to Projects
        </Button>
      </Flex>

      <Card>
        <CardHeader borderBottom="1px solid" borderColor="gray.100">
          <Flex justify="space-between" align="flex-start" flexWrap="wrap" gap={3}>
            <Box>
              <Text fontSize="xs" fontWeight="600" color="gray.500">
                {project.responsibility?.name}
              </Text>
              <Heading size="md" color="navy.700" mt={1}>
                {project.name}
              </Heading>
              <Text fontSize="xs" color="gray.500" mt={1}>
                Start: {formatDate(project.startDate)} • Expected Completion: {formatDate(project.expectedCompletionDate)}
              </Text>
            </Box>
            <HStack spacing={2}>
              <StatusBadge status={project.priority} />
              <StatusBadge status={project.status} />
            </HStack>
          </Flex>
        </CardHeader>

        <CardBody>
          <Stack spacing={4}>
            <Text fontSize="sm" color="gray.700" whiteSpace="pre-wrap">
              {project.description}
            </Text>

            <Box>
              <Flex justify="space-between" mb={1}>
                <Text fontSize="xs" fontWeight="600" color="gray.600">
                  Overall Progress {project.manualProgressOverride ? '(Manual)' : '(Auto-calculated)'}
                </Text>
                <Text fontSize="xs" fontWeight="700" color="navy.700">
                  {project.progressPercentage}%
                </Text>
              </Flex>
              <Progress value={project.progressPercentage} size="sm" colorScheme="blue" borderRadius="full" />
            </Box>

            {project.notes && (
              <Box p={3} bg="gray.50" borderRadius="lg">
                <Text fontSize="xs" fontWeight="700" color="navy.700">Project Notes</Text>
                <Text fontSize="sm" color="gray.700" mt={1}>{project.notes}</Text>
              </Box>
            )}

            {project.assignments?.length > 0 && (
              <Box>
                <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase" mb={1}>
                  Assigned Interns
                </Text>
                <HStack spacing={2} flexWrap="wrap">
                  {project.assignments.map((a) => (
                    <Box key={a.id} px={3} py={1} bg="navy.50" borderRadius="full" fontSize="xs" color="navy.700" fontWeight="600">
                      {a.user?.name}
                    </Box>
                  ))}
                </HStack>
              </Box>
            )}
          </Stack>
        </CardBody>
      </Card>

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={5}>
        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">
              Linked Daily Activities ({project.activities?.length || 0})
            </Heading>
          </CardHeader>
          <CardBody>
            {project.activities?.length === 0 ? (
              <Text fontSize="sm" color="gray.500">No daily activities linked to this project yet.</Text>
            ) : (
              <VStack align="stretch" spacing={2.5}>
                {project.activities.map((a) => (
                  <Flex
                    key={a.id}
                    justify="space-between"
                    align="center"
                    p={2.5}
                    borderWidth="1px"
                    borderColor="gray.100"
                    borderRadius="md"
                    cursor="pointer"
                    _hover={{ bg: 'gray.50' }}
                    onClick={() => navigate(`/activities/${a.id}`)}
                  >
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="600" color="navy.700" noOfLines={1}>{a.taskTitle}</Text>
                      <Text fontSize="xs" color="gray.500">
                        {formatDate(a.activityDate)} • {a.intern?.name} • {a.timeSpentHours}h
                      </Text>
                    </Box>
                    <StatusBadge status={a.status} />
                  </Flex>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">
              Deliverables ({project.deliverables?.length || 0})
            </Heading>
          </CardHeader>
          <CardBody>
            {project.deliverables?.length === 0 ? (
              <Text fontSize="sm" color="gray.500">No deliverables linked to this project yet.</Text>
            ) : (
              <VStack align="stretch" spacing={2.5}>
                {project.deliverables.map((d) => (
                  <Flex
                    key={d.id}
                    justify="space-between"
                    align="center"
                    p={2.5}
                    borderWidth="1px"
                    borderColor="gray.100"
                    borderRadius="md"
                  >
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="600" color="navy.700" noOfLines={1}>{d.title}</Text>
                      <Text fontSize="xs" color="gray.500">{formatDate(d.submissionDate)}</Text>
                    </Box>
                    <StatusBadge status={d.directorReviewStatus} />
                  </Flex>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
