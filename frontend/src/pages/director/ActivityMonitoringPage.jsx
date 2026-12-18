import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  HStack,
  Input,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useToast
} from '@chakra-ui/react';
import { Download, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function ActivityMonitoringPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [interns, setInterns] = useState([]);
  const [responsibilities, setResponsibilities] = useState([]);
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    internId: '',
    responsibilityId: '',
    status: '',
    startDate: '',
    endDate: '',
    page: 1
  });

  useEffect(() => {
    Promise.all([api.get('/users?role=INTERN'), api.get('/responsibilities')])
      .then(([uRes, rRes]) => {
        setInterns(uRes.users || []);
        setResponsibilities(rRes.responsibilities || []);
      })
      .catch(() => {});
  }, []);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== null) params.set(k, String(v));
      });
      const res = await api.get(`/activities?${params.toString()}`);
      setActivities(res.activities || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast({ title: 'Failed to load activities', description: err.message, status: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleExport = () => {
    const params = new URLSearchParams();
    if (filters.internId) params.set('internId', filters.internId);
    if (filters.responsibilityId) params.set('responsibilityId', filters.responsibilityId);
    if (filters.status) params.set('status', filters.status);
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    api.download(`/reports/export/csv?${params.toString()}`, 'rif-activity-monitoring.csv');
  };

  return (
    <Stack spacing={5}>
      <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Activity Monitoring</Heading>
          <Text fontSize="sm" color="gray.600">
            Monitor daily activities across all interns ({pagination.total} records)
          </Text>
        </Box>
        <Button size="sm" variant="outline" leftIcon={<Download size={15} />} onClick={handleExport}>
          Export Filtered CSV
        </Button>
      </Flex>

      <Card>
        <CardBody>
          <SimpleGrid columns={{ base: 1, md: 3, lg: 6 }} spacing={3}>
            <Box position="relative">
              <Input
                size="sm"
                pl={8}
                placeholder="Search tasks..."
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              />
              <Box position="absolute" left={2.5} top="50%" transform="translateY(-50%)" color="gray.400">
                <Search size={14} />
              </Box>
            </Box>

            <Select
              size="sm"
              placeholder="All Interns"
              value={filters.internId}
              onChange={(e) => setFilters((f) => ({ ...f, internId: e.target.value, page: 1 }))}
            >
              {interns.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </Select>

            <Select
              size="sm"
              placeholder="All Responsibilities"
              value={filters.responsibilityId}
              onChange={(e) => setFilters((f) => ({ ...f, responsibilityId: e.target.value, page: 1 }))}
            >
              {responsibilities.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </Select>

            <Select
              size="sm"
              placeholder="All Statuses"
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
            >
              <option value="COMPLETED">Completed</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="PENDING">Pending</option>
            </Select>

            <Input
              size="sm"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value, page: 1 }))}
            />

            <Input
              size="sm"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))}
            />
          </SimpleGrid>
        </CardBody>
      </Card>

      <Card overflow="hidden">
        <CardBody p={0}>
          {!loading && activities.length === 0 ? (
            <Box p={6}>
              <EmptyState title="No activities match these filters" description="Adjust the filters above to view intern activities." />
            </Box>
          ) : (
            <Box overflowX="auto">
              <Table size="sm">
                <Thead bg="gray.50">
                  <Tr>
                    <Th>Date</Th>
                    <Th>Intern</Th>
                    <Th>Task Title</Th>
                    <Th>Responsibility</Th>
                    <Th>Project</Th>
                    <Th isNumeric>Hours</Th>
                    <Th>Status</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {activities.map((a) => (
                    <Tr key={a.id} _hover={{ bg: 'gray.50', cursor: 'pointer' }} onClick={() => navigate(`/activities/${a.id}`)}>
                      <Td fontSize="xs" whiteSpace="nowrap">{formatDate(a.activityDate)}</Td>
                      <Td fontSize="xs" fontWeight="600" color="navy.700">{a.intern?.name}</Td>
                      <Td fontSize="sm" fontWeight="600" maxW="240px" isTruncated>{a.taskTitle}</Td>
                      <Td fontSize="xs" maxW="200px" isTruncated>{a.responsibility?.name}</Td>
                      <Td fontSize="xs" color="gray.600">{a.project?.name || '—'}</Td>
                      <Td isNumeric fontSize="xs">{a.timeSpentHours}h</Td>
                      <Td><StatusBadge status={a.status} /></Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          )}
        </CardBody>
      </Card>

      {pagination.totalPages > 1 && (
        <Flex justify="space-between" align="center">
          <Text fontSize="xs" color="gray.500">Page {pagination.page} of {pagination.totalPages}</Text>
          <HStack>
            <Button size="xs" variant="outline" isDisabled={pagination.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
              Previous
            </Button>
            <Button size="xs" variant="outline" isDisabled={pagination.page >= pagination.totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
              Next
            </Button>
          </HStack>
        </Flex>
      )}
    </Stack>
  );
}
