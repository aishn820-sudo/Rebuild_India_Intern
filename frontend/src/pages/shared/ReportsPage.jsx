import { useCallback, useEffect, useState } from 'react';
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
  Input,
  Select,
  SimpleGrid,
  Stack,
  Tab,
  TabList,
  Tabs,
  Text,
  useColorModeValue,
  useToast,
  VStack
} from '@chakra-ui/react';
import { Download, FileText } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, toInputDate } from '../../utils/formatters';

export default function ReportsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const axisColor = useColorModeValue('#4A5568', '#CBD5E0');
  const gridColor = useColorModeValue('#E2E8F0', 'rgba(255, 255, 255, 0.12)');
  const barFill = useColorModeValue('#0D3B66', '#F59E0B');
  const lineLogged = useColorModeValue('#0D3B66', '#F59E0B');
  const lineCompleted = useColorModeValue('#136F24', '#22C55E');
  const tooltipStyle = useColorModeValue(
    { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#1A202C', borderRadius: '8px' },
    { backgroundColor: '#0D2137', borderColor: 'rgba(255,255,255,0.2)', color: '#F7FAFC', borderRadius: '8px' }
  );
  const achieveText = useColorModeValue('green.800', 'green.200');
  const challengeText = useColorModeValue('orange.800', 'orange.200');
  const nextText = useColorModeValue('blue.800', 'blue.200');

  const [tabIndex, setTabIndex] = useState(0); // 0=weekly, 1=monthly, 2=custom
  const showFiltersCard = user?.role === 'DIRECTOR' || tabIndex === 1 || tabIndex === 2;
  const [report, setReport] = useState(null);
  const [interns, setInterns] = useState([]);
  const [responsibilities, setResponsibilities] = useState([]);
  const [projects, setProjects] = useState([]);

  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [filters, setFilters] = useState({
    internId: searchParams.get('internId') || '',
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1),
    startDate: toInputDate(firstOfMonth),
    endDate: toInputDate(now),
    responsibilityId: '',
    projectId: '',
    status: ''
  });

  useEffect(() => {
    api.get('/responsibilities').then((r) => setResponsibilities(r.responsibilities || [])).catch(() => {});
    api.get('/projects').then((p) => setProjects(p.projects || [])).catch(() => {});
    if (user?.role === 'DIRECTOR') {
      api.get('/users?role=INTERN').then((u) => setInterns(u.users || [])).catch(() => {});
    }
  }, [user?.role]);

  const loadReport = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filters.internId) params.set('internId', filters.internId);

      let url = '/reports/weekly';
      if (tabIndex === 1) {
        params.set('year', filters.year);
        params.set('month', filters.month);
        url = '/reports/monthly';
      } else if (tabIndex === 2) {
        params.set('startDate', filters.startDate);
        params.set('endDate', filters.endDate);
        if (filters.responsibilityId) params.set('responsibilityId', filters.responsibilityId);
        if (filters.projectId) params.set('projectId', filters.projectId);
        if (filters.status) params.set('status', filters.status);
        url = '/reports/custom';
      }

      const res = await api.get(`${url}?${params.toString()}`);
      setReport(res.report);
    } catch (err) {
      toast({ title: 'Could not generate report', description: err.message, status: 'error' });
    }
  }, [filters, tabIndex, toast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const buildExportParams = () => {
    const params = new URLSearchParams();
    if (filters.internId) params.set('internId', filters.internId);
    if (tabIndex === 0) params.set('type', 'weekly');
    if (tabIndex === 1) {
      params.set('type', 'monthly');
      params.set('year', filters.year);
      params.set('month', filters.month);
    }
    if (tabIndex === 2) {
      params.set('type', 'custom');
      params.set('startDate', filters.startDate);
      params.set('endDate', filters.endDate);
      if (filters.responsibilityId) params.set('responsibilityId', filters.responsibilityId);
      if (filters.projectId) params.set('projectId', filters.projectId);
      if (filters.status) params.set('status', filters.status);
    }
    return params.toString();
  };

  const s = report?.summary || {};

  return (
    <Stack spacing={5}>
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Reports & Analytics</Heading>
          <Text fontSize="sm" color="gray.600">
            Dynamically generated weekly, monthly, and custom contribution reports.
          </Text>
        </Box>
        <HStack spacing={2}>
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download size={15} />}
            onClick={() => api.download(`/reports/export/csv?${buildExportParams()}`, 'rif-report.csv')}
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            leftIcon={<FileText size={15} />}
            onClick={() => api.download(`/reports/export/pdf?${buildExportParams()}`, 'rif-report.pdf')}
          >
            Export PDF
          </Button>
        </HStack>
      </Flex>

      <Tabs index={tabIndex} onChange={setTabIndex} colorScheme="blue" variant="enclosed">
        <TabList>
          <Tab>Weekly Report</Tab>
          <Tab>Monthly Report</Tab>
          <Tab>Custom Report</Tab>
        </TabList>
      </Tabs>

      {/* Filters Bar (only shown when filters are applicable) */}
      {showFiltersCard && (
        <Card>
          <CardBody>
            <SimpleGrid columns={{ base: 1, md: 3, lg: 6 }} spacing={3}>
            {user?.role === 'DIRECTOR' && (
              <Select
                size="sm"
                placeholder="All Interns"
                value={filters.internId}
                onChange={(e) => setFilters((f) => ({ ...f, internId: e.target.value }))}
              >
                {interns.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </Select>
            )}

            {tabIndex === 1 && (
              <>
                <Select size="sm" value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value }))}>
                  {Array.from({ length: 12 }, (_, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {new Date(2026, idx, 1).toLocaleString('en-IN', { month: 'long' })}
                    </option>
                  ))}
                </Select>
                <Input
                  size="sm"
                  type="number"
                  value={filters.year}
                  onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
                />
              </>
            )}

            {tabIndex === 2 && (
              <>
                <Input
                  size="sm"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
                />
                <Input
                  size="sm"
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
                />
                <Select
                  size="sm"
                  placeholder="All Responsibilities"
                  value={filters.responsibilityId}
                  onChange={(e) => setFilters((f) => ({ ...f, responsibilityId: e.target.value }))}
                >
                  {responsibilities.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </Select>
                <Select
                  size="sm"
                  placeholder="All Projects"
                  value={filters.projectId}
                  onChange={(e) => setFilters((f) => ({ ...f, projectId: e.target.value }))}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
                <Select
                  size="sm"
                  placeholder="All Statuses"
                  value={filters.status}
                  onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="COMPLETED">Completed</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="PENDING">Pending</option>
                </Select>
              </>
            )}
            </SimpleGrid>
          </CardBody>
        </Card>
      )}

      {/* Summary KPIs */}
      <SimpleGrid columns={{ base: 2, md: 3, lg: 6 }} spacing={4}>
        <Card><CardBody><Text fontSize="xs" color="gray.500">Total Activities</Text><Heading size="md" color="navy.700">{s.totalActivities || 0}</Heading></CardBody></Card>
        <Card><CardBody><Text fontSize="xs" color="gray.500">Completed</Text><Heading size="md" color="green.600">{s.completedActivities || 0}</Heading></CardBody></Card>
        <Card><CardBody><Text fontSize="xs" color="gray.500">In Progress</Text><Heading size="md" color="blue.600">{s.inProgressActivities || 0}</Heading></CardBody></Card>
        <Card><CardBody><Text fontSize="xs" color="gray.500">Time Spent</Text><Heading size="md" color="navy.700">{s.totalTimeHours || 0}h</Heading></CardBody></Card>
        <Card><CardBody><Text fontSize="xs" color="gray.500">Deliverables</Text><Heading size="md" color="purple.600">{s.deliverablesSubmitted || 0}</Heading></CardBody></Card>
        <Card><CardBody><Text fontSize="xs" color="gray.500">Projects Updated</Text><Heading size="md" color="orange.500">{s.projectsUpdatedCount || 0}</Heading></CardBody></Card>
      </SimpleGrid>

      {/* Charts */}
      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={5}>
        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">Responsibility-Wise Contribution</Heading>
          </CardHeader>
          <CardBody>
            <Box h="260px">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report?.responsibilityDistribution || []} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <YAxis type="category" dataKey="name" width={175} tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Activities" fill={barFill} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">Progress Trend</Heading>
          </CardHeader>
          <CardBody>
            <Box h="260px">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report?.dailyTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="activities" name="Logged" stroke={lineLogged} strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="completed" name="Completed" stroke={lineCompleted} strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </CardBody>
        </Card>
      </Grid>

      {/* Key Achievements, Challenges & Next Priorities */}
      <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={5}>
        <Card>
          <CardHeader pb={2}><Heading size="sm" color="navy.700">Key Achievements</Heading></CardHeader>
          <CardBody>
            {(!report?.keyAchievements || report.keyAchievements.length === 0) ? (
              <Text fontSize="xs" color="gray.500">No completed tasks in this period.</Text>
            ) : (
              <VStack align="stretch" spacing={2}>
                {report.keyAchievements.map((k) => (
                  <Box key={k.id} p={2.5} bg="green.50" borderRadius="md">
                    <Text fontSize="xs" fontWeight="700" color={achieveText}>{k.taskTitle}</Text>
                    <Text fontSize="11px" color="gray.600">{formatDate(k.date)} • {k.responsibility}</Text>
                  </Box>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2}><Heading size="sm" color="navy.700">Challenges Faced</Heading></CardHeader>
          <CardBody>
            {(!report?.challenges || report.challenges.length === 0) ? (
              <Text fontSize="xs" color="gray.500">No challenges logged in this period.</Text>
            ) : (
              <VStack align="stretch" spacing={2}>
                {report.challenges.map((c) => (
                  <Box key={c.id} p={2.5} bg="orange.50" borderRadius="md">
                    <Text fontSize="xs" fontWeight="700" color={challengeText}>{c.taskTitle}</Text>
                    <Text fontSize="xs" color="gray.700">{c.challenge}</Text>
                  </Box>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2}><Heading size="sm" color="navy.700">Next Priorities</Heading></CardHeader>
          <CardBody>
            {(!report?.nextPriorities || report.nextPriorities.length === 0) ? (
              <Text fontSize="xs" color="gray.500">No next steps logged in this period.</Text>
            ) : (
              <VStack align="stretch" spacing={2}>
                {report.nextPriorities.map((n) => (
                  <Box key={n.id} p={2.5} bg="blue.50" borderRadius="md">
                    <Text fontSize="xs" fontWeight="700" color={nextText}>{n.taskTitle}</Text>
                    <Text fontSize="xs" color="gray.700">{n.nextStep}</Text>
                  </Box>
                ))}
              </VStack>
            )}
          </CardBody>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
