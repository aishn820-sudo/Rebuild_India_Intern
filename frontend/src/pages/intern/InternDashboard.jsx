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
  HStack,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  VStack,
  useColorModeValue
} from '@chakra-ui/react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck,
  FolderKanban,
  PlusCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';

function KpiCard({ label, value, icon: Icon, accentColor }) {
  const valueCol = useColorModeValue('navy.700', 'white');
  const iconBg = useColorModeValue('navy.50', 'whiteAlpha.100');
  const defaultIconCol = useColorModeValue('navy.700', 'blue.200');
  const labelCol = useColorModeValue('gray.500', 'gray.400');
  return (
    <Card>
      <CardBody>
        <Flex justify="space-between" align="flex-start">
          <Box>
            <Text fontSize="xs" fontWeight="600" color={labelCol} textTransform="uppercase">
              {label}
            </Text>
            <Heading size="lg" color={valueCol} mt={1}>
              {value}
            </Heading>
          </Box>
          <Box p={2.5} borderRadius="lg" bg={iconBg} color={accentColor || defaultIconCol}>
            <Icon size={20} />
          </Box>
        </Flex>
      </CardBody>
    </Card>
  );
}

export default function InternDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const subtleBg = useColorModeValue('gray.50', 'whiteAlpha.100');
  const subTextCol = useColorModeValue('gray.600', 'gray.400');
  const itemBorderCol = useColorModeValue('gray.100', 'whiteAlpha.200');
  const primaryTextCol = useColorModeValue('navy.700', 'white');

  useEffect(() => {
    api
      .get('/dashboard/intern')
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
    totalActivities: 0,
    completedActivities: 0,
    activeProjects: 0,
    deliverablesSubmitted: 0,
    pendingReviews: 0
  };
  const dist = data?.responsibilityDistribution || [];
  const hasDistData = dist.some((d) => d.count > 0);
  const recentActivities = data?.recentActivities || [];
  const activeProjects = data?.activeProjects || [];
  const weekly = data?.weeklyOverview || {
    activitiesThisWeek: 0,
    completedThisWeek: 0,
    deliverablesSubmitted: 0,
    projectsUpdated: 0,
    reviewsReceived: 0
  };

  return (
    <Stack spacing={6}>
      {/* Header */}
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3}>
        <Box>
          <Heading size="md" color="navy.700">
            Welcome back, {user?.name}!
          </Heading>
          <Text fontSize="sm" color="gray.600">
            {user?.designation} • Reporting to {user?.reportingTo}
          </Text>
        </Box>
        <HStack spacing={2} flexWrap="wrap">
          <Button leftIcon={<PlusCircle size={16} />} size="sm" onClick={() => navigate('/activities/new')}>
            Add Daily Activity
          </Button>
          <Button leftIcon={<FolderKanban size={16} />} size="sm" variant="outline" onClick={() => navigate('/projects')}>
            Create Project
          </Button>
          <Button leftIcon={<FileCheck size={16} />} size="sm" variant="outline" onClick={() => navigate('/deliverables')}>
            Submit Deliverable
          </Button>
          <Button leftIcon={<BarChart3 size={16} />} size="sm" variant="ghost" onClick={() => navigate('/reports')}>
            View Reports
          </Button>
        </HStack>
      </Flex>

      {/* 5 KPI Cards */}
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} spacing={4}>
        <KpiCard label="Total Activities Logged" value={kpis.totalActivities} icon={ClipboardList} />
        <KpiCard label="Completed Activities" value={kpis.completedActivities} icon={CheckCircle2} accentColor="green.600" />
        <KpiCard label="Active Projects" value={kpis.activeProjects} icon={FolderKanban} accentColor="blue.600" />
        <KpiCard label="Deliverables Submitted" value={kpis.deliverablesSubmitted} icon={FileCheck} accentColor="purple.600" />
        <KpiCard label="Pending Reviews" value={kpis.pendingReviews} icon={Clock} accentColor="orange.500" />
      </SimpleGrid>

      {/* Charts + Weekly Overview */}
      <Grid templateColumns={{ base: '1fr', lg: '2fr 1fr' }} gap={5}>
        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">
              Responsibility Distribution
            </Heading>
            <Text fontSize="xs" color="gray.500">
              Activities recorded across the five official internship responsibilities
            </Text>
          </CardHeader>
          <CardBody>
            {!hasDistData ? (
              <EmptyState
                icon={ClipboardList}
                title="No activities logged yet"
                description="Start by logging your first daily activity to see your responsibility distribution."
                actionLabel="Add Daily Activity"
                onAction={() => navigate('/activities/new')}
              />
            ) : (
              <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4} alignItems="center">
                <Box h="240px">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dist.filter((d) => d.count > 0)}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {dist
                          .filter((d) => d.count > 0)
                          .map((entry) => (
                            <Cell
                              key={entry.id}
                              fill={entry.color === '#0F2942' ? '#3182CE' : entry.color}
                            />
                          ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
                <VStack align="stretch" spacing={2.5}>
                  {dist.map((item) => (
                    <Flex key={item.id} justify="space-between" align="center" fontSize="xs">
                      <HStack spacing={2} minW={0}>
                        <Box
                          w="10px"
                          h="10px"
                          borderRadius="full"
                          bg={item.color === '#0F2942' ? '#3182CE' : item.color}
                          flexShrink={0}
                        />
                        <Text color={primaryTextCol} noOfLines={1} title={item.name}>
                          {item.name}
                        </Text>
                      </HStack>
                      <Text fontWeight="700" color={primaryTextCol} ml={2}>
                        {item.count}
                      </Text>
                    </Flex>
                  ))}
                </VStack>
              </Grid>
            )}
          </CardBody>
        </Card>

        {/* Weekly Overview */}
        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">
              Weekly Overview
            </Heading>
            <Text fontSize="xs" color="gray.500">
              Current week summary
            </Text>
          </CardHeader>
          <CardBody>
            <VStack align="stretch" spacing={3.5}>
              <Flex justify="space-between" p={3} bg={subtleBg} borderRadius="lg">
                <Text fontSize="sm" color={subTextCol}>Activities recorded this week</Text>
                <Text fontSize="sm" fontWeight="700" color={primaryTextCol}>{weekly.activitiesThisWeek}</Text>
              </Flex>
              <Flex justify="space-between" p={3} bg={subtleBg} borderRadius="lg">
                <Text fontSize="sm" color={subTextCol}>Completed tasks</Text>
                <Text fontSize="sm" fontWeight="700" color="green.500">{weekly.completedThisWeek}</Text>
              </Flex>
              <Flex justify="space-between" p={3} bg={subtleBg} borderRadius="lg">
                <Text fontSize="sm" color={subTextCol}>Deliverables submitted</Text>
                <Text fontSize="sm" fontWeight="700" color="purple.400">{weekly.deliverablesSubmitted}</Text>
              </Flex>
              <Flex justify="space-between" p={3} bg={subtleBg} borderRadius="lg">
                <Text fontSize="sm" color={subTextCol}>Projects updated</Text>
                <Text fontSize="sm" fontWeight="700" color="blue.400">{weekly.projectsUpdated}</Text>
              </Flex>
            </VStack>
          </CardBody>
        </Card>
      </Grid>

      {/* Recent Activities + Active Projects */}
      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={5}>
        <Card>
          <CardHeader pb={2} display="flex" justifyContent="space-between" alignItems="center">
            <Heading size="sm" color="navy.700">Recent Activities</Heading>
            <Button size="xs" variant="link" onClick={() => navigate('/work-log')}>
              View Work Log
            </Button>
          </CardHeader>
          <CardBody>
            {recentActivities.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No recent activities"
                description="Your daily work entries will appear here once recorded."
                actionLabel="Log Activity"
                onAction={() => navigate('/activities/new')}
              />
            ) : (
              <VStack align="stretch" spacing={3}>
                {recentActivities.map((act) => (
                  <Flex
                    key={act.id}
                    justify="space-between"
                    align="center"
                    p={3}
                    borderWidth="1px"
                    borderColor={itemBorderCol}
                    borderRadius="lg"
                    cursor="pointer"
                    _hover={{ bg: subtleBg }}
                    onClick={() => navigate(`/activities/${act.id}`)}
                  >
                    <Box minW={0} pr={3}>
                      <Text fontSize="sm" fontWeight="600" color={primaryTextCol} noOfLines={1}>
                        {act.taskTitle}
                      </Text>
                      <Text fontSize="xs" color={subTextCol} noOfLines={1}>
                        {formatDate(act.activityDate)} • {act.responsibility?.name}
                      </Text>
                    </Box>
                    <StatusBadge status={act.status} />
                  </Flex>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2} display="flex" justifyContent="space-between" alignItems="center">
            <Heading size="sm" color="navy.700">Active Projects</Heading>
            <Button size="xs" variant="link" onClick={() => navigate('/projects')}>
              All Projects
            </Button>
          </CardHeader>
          <CardBody>
            {activeProjects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No active projects"
                description="Create a project to group related daily activities and deliverables."
                actionLabel="Create Project"
                onAction={() => navigate('/projects')}
              />
            ) : (
              <VStack align="stretch" spacing={3}>
                {activeProjects.map((proj) => (
                  <Box
                    key={proj.id}
                    p={3}
                    borderWidth="1px"
                    borderColor={itemBorderCol}
                    borderRadius="lg"
                    cursor="pointer"
                    _hover={{ bg: subtleBg }}
                    onClick={() => navigate(`/projects/${proj.id}`)}
                  >
                    <Flex justify="space-between" align="center" mb={1.5}>
                      <Text fontSize="sm" fontWeight="600" color={primaryTextCol} noOfLines={1}>
                        {proj.name}
                      </Text>
                      <StatusBadge status={proj.status} />
                    </Flex>
                    <Flex justify="space-between" align="center" mb={1}>
                      <Text fontSize="xs" color={subTextCol} noOfLines={1}>
                        {proj.responsibility?.name}
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color={primaryTextCol}>
                        {proj.progressPercentage}%
                      </Text>
                    </Flex>
                    <Progress value={proj.progressPercentage} size="xs" colorScheme="blue" borderRadius="full" />
                  </Box>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>
      </Grid>
    </Stack>
  );
}
