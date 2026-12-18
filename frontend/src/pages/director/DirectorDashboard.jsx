import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Grid,
  Heading,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  VStack
} from '@chakra-ui/react';
import { CheckCircle2, ClipboardList, Clock, FileCheck, FolderKanban, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';

function StatBox({ label, value, icon: Icon }) {
  return (
    <Card>
      <CardBody>
        <Flex justify="space-between" align="flex-start">
          <Box>
            <Text fontSize="xs" fontWeight="600" color="gray.500" textTransform="uppercase">
              {label}
            </Text>
            <Heading size="lg" color="navy.700" mt={1}>
              {value}
            </Heading>
          </Box>
          <Box p={2.5} borderRadius="lg" bg="navy.50" color="navy.700">
            <Icon size={20} />
          </Box>
        </Flex>
      </CardBody>
    </Card>
  );
}

export default function DirectorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/director')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Stack spacing={5}>
        <Skeleton h="40px" w="320px" />
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} spacing={4}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} h="100px" borderRadius="xl" />
          ))}
        </SimpleGrid>
      </Stack>
    );
  }

  const kpis = data?.kpis || {
    totalInterns: 0,
    totalActivities: 0,
    completedDeliverables: 0,
    activeProjects: 0,
    pendingReviews: 0
  };
  const internPerformance = data?.internPerformance || [];
  const pendingDeliverables = data?.pendingDeliverables || [];
  const recentActivities = data?.recentActivities || [];

  return (
    <Stack spacing={6}>
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3}>
        <Box>
          <Heading size="md" color="navy.700">
            Executive Director Dashboard
          </Heading>
          <Text fontSize="sm" color="gray.600">
            Welcome, {user?.name} • Rebuild India Foundation Intern Monitoring & Review
          </Text>
        </Box>
        <Button size="sm" onClick={() => navigate('/director/admin')}>
          Manage Intern Accounts
        </Button>
      </Flex>

      <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} spacing={4}>
        <StatBox label="Total Interns" value={kpis.totalInterns} icon={Users} />
        <StatBox label="Activities Recorded" value={kpis.totalActivities} icon={ClipboardList} />
        <StatBox label="Approved Deliverables" value={kpis.completedDeliverables} icon={CheckCircle2} />
        <StatBox label="Active Projects" value={kpis.activeProjects} icon={FolderKanban} />
        <StatBox label="Pending Reviews" value={kpis.pendingReviews} icon={Clock} />
      </SimpleGrid>

      {/* Intern Performance Overview */}
      <Card overflow="hidden">
        <CardHeader borderBottom="1px solid" borderColor="gray.100" display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Heading size="sm" color="navy.700">Intern Performance Overview</Heading>
            <Text fontSize="xs" color="gray.500">Click any intern to open their detailed contribution profile</Text>
          </Box>
        </CardHeader>
        <CardBody p={0}>
          {internPerformance.length === 0 ? (
            <Box p={6}>
              <EmptyState
                icon={Users}
                title="No interns registered yet"
                description="Create an intern account in Administration to start tracking contributions."
                actionLabel="Add Intern Account"
                onAction={() => navigate('/director/admin')}
              />
            </Box>
          ) : (
            <Box overflowX="auto">
              <Table size="sm">
                <Thead bg="gray.50">
                  <Tr>
                    <Th>Intern Name</Th>
                    <Th>Designation</Th>
                    <Th isNumeric>Activities</Th>
                    <Th isNumeric>Completed</Th>
                    <Th isNumeric>Projects</Th>
                    <Th isNumeric>Deliverables</Th>
                    <Th isNumeric>Pending Reviews</Th>
                    <Th>Last Updated</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {internPerformance.map((intern) => (
                    <Tr
                      key={intern.id}
                      _hover={{ bg: 'gray.50', cursor: 'pointer' }}
                      onClick={() => navigate(`/director/interns/${intern.id}`)}
                    >
                      <Td fontWeight="600" color="navy.700">{intern.name}</Td>
                      <Td fontSize="xs" color="gray.600">{intern.designation}</Td>
                      <Td isNumeric fontWeight="600">{intern.totalActivities}</Td>
                      <Td isNumeric color="green.600" fontWeight="600">{intern.completedActivities}</Td>
                      <Td isNumeric>{intern.projectsCount}</Td>
                      <Td isNumeric>{intern.deliverablesCount}</Td>
                      <Td isNumeric color={intern.pendingReviews > 0 ? 'orange.600' : 'gray.500'} fontWeight="600">
                        {intern.pendingReviews}
                      </Td>
                      <Td fontSize="xs" color="gray.500">{formatDate(intern.lastUpdated)}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          )}
        </CardBody>
      </Card>

      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={5}>
        <Card>
          <CardHeader pb={2} display="flex" justifyContent="space-between" alignItems="center">
            <Heading size="sm" color="navy.700">Pending Deliverable Reviews</Heading>
            <Button size="xs" variant="link" onClick={() => navigate('/director/deliverables')}>
              Review All
            </Button>
          </CardHeader>
          <CardBody>
            {pendingDeliverables.length === 0 ? (
              <EmptyState
                icon={FileCheck}
                title="No pending deliverable reviews"
                description="Submitted deliverables awaiting your review will appear here."
              />
            ) : (
              <VStack align="stretch" spacing={2.5}>
                {pendingDeliverables.map((d) => (
                  <Flex
                    key={d.id}
                    justify="space-between"
                    align="center"
                    p={3}
                    borderWidth="1px"
                    borderColor="gray.100"
                    borderRadius="lg"
                    cursor="pointer"
                    _hover={{ bg: 'gray.50' }}
                    onClick={() => navigate('/director/deliverables')}
                  >
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="600" color="navy.700" noOfLines={1}>{d.title}</Text>
                      <Text fontSize="xs" color="gray.500">{d.intern?.name} • {d.responsibility?.name}</Text>
                    </Box>
                    <StatusBadge status={d.directorReviewStatus} />
                  </Flex>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2} display="flex" justifyContent="space-between" alignItems="center">
            <Heading size="sm" color="navy.700">Latest Intern Activities</Heading>
            <Button size="xs" variant="link" onClick={() => navigate('/director/activities')}>
              Monitor All
            </Button>
          </CardHeader>
          <CardBody>
            {recentActivities.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No activities recorded yet"
                description="Daily activities logged by interns will appear here."
              />
            ) : (
              <VStack align="stretch" spacing={2.5}>
                {recentActivities.slice(0, 6).map((a) => (
                  <Flex
                    key={a.id}
                    justify="space-between"
                    align="center"
                    p={3}
                    borderWidth="1px"
                    borderColor="gray.100"
                    borderRadius="lg"
                    cursor="pointer"
                    _hover={{ bg: 'gray.50' }}
                    onClick={() => navigate(`/activities/${a.id}`)}
                  >
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="600" color="navy.700" noOfLines={1}>{a.taskTitle}</Text>
                      <Text fontSize="xs" color="gray.500">
                        {a.intern?.name} • {formatDate(a.activityDate)}
                      </Text>
                    </Box>
                    <StatusBadge status={a.status} />
                  </Flex>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>
      </Grid>
    </Stack>
  );
}
