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
  IconButton,
  useToast
} from '@chakra-ui/react';
import { Download, Edit, Eye, PlusCircle, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function DailyWorkLogPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [responsibilities, setResponsibilities] = useState([]);
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    responsibilityId: '',
    status: '',
    startDate: '',
    endDate: '',
    sortBy: 'activityDate',
    sortOrder: 'desc',
    page: 1
  });

  useEffect(() => {
    api.get('/responsibilities').then((res) => setResponsibilities(res.responsibilities || [])).catch(() => {});
  }, []);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) {
          params.set(k, String(v));
        }
      });
      const res = await api.get(`/activities?${params.toString()}`);
      setActivities(res.activities || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast({ title: 'Failed to load work log', description: err.message, status: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const handleExportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.startDate) params.set('startDate', filters.startDate);
      if (filters.endDate) params.set('endDate', filters.endDate);
      if (filters.responsibilityId) params.set('responsibilityId', filters.responsibilityId);
      if (filters.status) params.set('status', filters.status);
      await api.download(`/reports/export/csv?${params.toString()}`, 'rif-daily-work-log.csv');
    } catch (err) {
      toast({ title: 'Export failed', description: err.message, status: 'error' });
    }
  };

  return (
    <Stack spacing={5}>
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Daily Work Log</Heading>
          <Text fontSize="sm" color="gray.600">
            Complete history of your recorded activities ({pagination.total} total entries)
          </Text>
        </Box>
        <HStack spacing={2}>
          <Button size="sm" variant="outline" leftIcon={<Download size={15} />} onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button size="sm" leftIcon={<PlusCircle size={16} />} onClick={() => navigate('/activities/new')}>
            Add Activity
          </Button>
        </HStack>
      </Flex>

      {/* Filters */}
      <Card>
        <CardBody>
          <SimpleGrid columns={{ base: 1, md: 3, lg: 6 }} spacing={3}>
            <Box position="relative">
              <Input
                size="sm"
                pl={8}
                placeholder="Search title or details..."
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              />
              <Box position="absolute" left={2.5} top="50%" transform="translateY(-50%)" color="gray.400">
                <Search size={14} />
              </Box>
            </Box>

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
              title="Start date"
            />

            <Input
              size="sm"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))}
              title="End date"
            />

            <Select
              size="sm"
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(':');
                setFilters((f) => ({ ...f, sortBy, sortOrder, page: 1 }));
              }}
            >
              <option value="activityDate:desc">Newest First</option>
              <option value="activityDate:asc">Oldest First</option>
              <option value="timeSpentHours:desc">Most Hours</option>
              <option value="taskTitle:asc">Title (A-Z)</option>
            </Select>
          </SimpleGrid>
        </CardBody>
      </Card>

      {/* Table */}
      <Card overflow="hidden">
        <CardBody p={0}>
          {!loading && activities.length === 0 ? (
            <Box p={6}>
              <EmptyState
                title="No matching activities found"
                description="Try adjusting your search filters or log a new daily activity."
                actionLabel="Add Daily Activity"
                onAction={() => navigate('/activities/new')}
              />
            </Box>
          ) : (
            <Box overflowX="auto">
              <Table size="sm" variant="simple">
                <Thead bg="gray.50">
                  <Tr>
                    <Th>Date</Th>
                    <Th>Task Title</Th>
                    <Th>Responsibility</Th>
                    <Th>Project</Th>
                    <Th isNumeric>Time</Th>
                    <Th>Status</Th>
                    <Th>Deliverable</Th>
                    <Th textAlign="right">Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {activities.map((act) => (
                    <Tr
                      key={act.id}
                      _hover={{ bg: 'gray.50', cursor: 'pointer' }}
                      onClick={() => navigate(`/activities/${act.id}`)}
                    >
                      <Td whiteSpace="nowrap" fontSize="xs" color="gray.600">
                        {formatDate(act.activityDate)}
                      </Td>
                      <Td fontWeight="600" color="navy.700" maxW="240px" isTruncated>
                        {act.taskTitle}
                      </Td>
                      <Td fontSize="xs" maxW="200px" isTruncated>
                        {act.responsibility?.name}
                      </Td>
                      <Td fontSize="xs" color="gray.600">
                        {act.project?.name || '—'}
                      </Td>
                      <Td isNumeric fontSize="xs">
                        {act.timeSpentHours}h
                      </Td>
                      <Td>
                        <StatusBadge status={act.status} />
                      </Td>
                      <Td fontSize="xs" maxW="160px" isTruncated color="gray.600">
                        {act.deliverableOutput || '—'}
                      </Td>
                      <Td textAlign="right" onClick={(e) => e.stopPropagation()}>
                        <HStack justify="flex-end" spacing={1}>
                          <IconButton
                            size="xs"
                            variant="ghost"
                            icon={<Eye size={14} />}
                            aria-label="View details"
                            onClick={() => navigate(`/activities/${act.id}`)}
                          />
                          <IconButton
                            size="xs"
                            variant="ghost"
                            icon={<Edit size={14} />}
                            aria-label="Edit activity"
                            onClick={() => navigate(`/activities/${act.id}/edit`)}
                          />
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          )}
        </CardBody>
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Flex justify="space-between" align="center">
          <Text fontSize="xs" color="gray.500">
            Page {pagination.page} of {pagination.totalPages}
          </Text>
          <HStack spacing={2}>
            <Button
              size="xs"
              variant="outline"
              isDisabled={pagination.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            >
              Previous
            </Button>
            <Button
              size="xs"
              variant="outline"
              isDisabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            >
              Next
            </Button>
          </HStack>
        </Flex>
      )}
    </Stack>
  );
}
