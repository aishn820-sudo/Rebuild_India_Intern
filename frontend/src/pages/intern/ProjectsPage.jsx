import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  NumberInput,
  NumberInputField,
  Progress,
  Select,
  SimpleGrid,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  Textarea,
  useDisclosure,
  useToast
} from '@chakra-ui/react';
import { FolderKanban, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate, toInputDate } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';

function ProjectCard({ project, onOpenDetail, onEdit }) {
  return (
    <Card _hover={{ shadow: 'md', borderColor: 'navy.300' }} transition="all 0.15s">
      <CardBody>
        <Flex justify="space-between" align="flex-start" gap={2} mb={2}>
          <Heading
            size="sm"
            color="navy.700"
            cursor="pointer"
            _hover={{ textDecoration: 'underline' }}
            onClick={() => onOpenDetail(project.id)}
          >
            {project.name}
          </Heading>
          <StatusBadge status={project.status} />
        </Flex>

        <Text fontSize="xs" color="gray.600" noOfLines={2} mb={3}>
          {project.description}
        </Text>

        <Text fontSize="xs" fontWeight="600" color="navy.600" mb={2} noOfLines={1}>
          {project.responsibility?.name}
        </Text>

        <Flex justify="space-between" align="center" mb={1}>
          <Text fontSize="xs" color="gray.500">Progress</Text>
          <Text fontSize="xs" fontWeight="700" color="navy.700">{project.progressPercentage}%</Text>
        </Flex>
        <Progress value={project.progressPercentage} size="xs" colorScheme="blue" borderRadius="full" mb={3} />

        <Flex justify="space-between" align="center" fontSize="xs" color="gray.500">
          <HStack spacing={2}>
            <StatusBadge status={project.priority} />
            <Text>{project._count?.activities || 0} activities</Text>
            <Text>• {project._count?.deliverables || 0} deliverables</Text>
          </HStack>
          <Button size="xs" variant="ghost" onClick={() => onEdit(project)}>
            Edit
          </Button>
        </Flex>

        {project.expectedCompletionDate && (
          <Text fontSize="11px" color="gray.400" mt={2}>
            Target: {formatDate(project.expectedCompletionDate)}
          </Text>
        )}
      </CardBody>
    </Card>
  );
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [projects, setProjects] = useState([]);
  const [responsibilities, setResponsibilities] = useState([]);
  const [interns, setInterns] = useState([]);
  const [editingProject, setEditingProject] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    responsibilityId: '',
    startDate: '',
    expectedCompletionDate: '',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    progressPercentage: 0,
    manualProgressOverride: false,
    notes: '',
    assignedInternIds: []
  });

  const loadData = useCallback(async () => {
    try {
      const [projRes, respRes] = await Promise.all([
        api.get('/projects'),
        api.get('/responsibilities')
      ]);
      setProjects(projRes.projects || []);
      setResponsibilities(respRes.responsibilities || []);

      if (user?.role === 'DIRECTOR') {
        const usersRes = await api.get('/users?role=INTERN');
        setInterns(usersRes.users || []);
      }
    } catch (err) {
      toast({ title: 'Failed to load projects', description: err.message, status: 'error' });
    }
  }, [toast, user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingProject(null);
    setForm({
      name: '',
      description: '',
      responsibilityId: responsibilities[0]?.id ? String(responsibilities[0].id) : '',
      startDate: toInputDate(),
      expectedCompletionDate: '',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      progressPercentage: 0,
      manualProgressOverride: false,
      notes: '',
      assignedInternIds: []
    });
    onOpen();
  };

  const openEdit = (p) => {
    setEditingProject(p);
    setForm({
      name: p.name,
      description: p.description,
      responsibilityId: String(p.responsibilityId),
      startDate: p.startDate ? toInputDate(p.startDate) : '',
      expectedCompletionDate: p.expectedCompletionDate ? toInputDate(p.expectedCompletionDate) : '',
      priority: p.priority,
      status: p.status,
      progressPercentage: p.progressPercentage,
      manualProgressOverride: p.manualProgressOverride,
      notes: p.notes || '',
      assignedInternIds: (p.assignments || []).map((a) => a.userId)
    });
    onOpen();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        responsibilityId: Number(form.responsibilityId),
        progressPercentage: Number(form.progressPercentage || 0),
        startDate: form.startDate || null,
        expectedCompletionDate: form.expectedCompletionDate || null,
        notes: form.notes || null
      };

      if (editingProject) {
        await api.put(`/projects/${editingProject.id}`, payload);
        toast({ title: 'Project updated', status: 'success' });
      } else {
        await api.post('/projects', payload);
        toast({ title: 'Project created', status: 'success' });
      }
      onClose();
      loadData();
    } catch (err) {
      toast({ title: 'Could not save project', description: err.message, status: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const ongoing = projects.filter((p) => ['IN_PROGRESS', 'UNDER_REVIEW'].includes(p.status));
  const completed = projects.filter((p) => p.status === 'COMPLETED');
  const upcoming = projects.filter((p) => ['NOT_STARTED', 'ON_HOLD'].includes(p.status));

  const renderGrid = (list, emptyTitle) => {
    if (list.length === 0) {
      return (
        <EmptyState
          icon={FolderKanban}
          title={emptyTitle}
          description="Projects group related daily activities and deliverables under an official responsibility."
          actionLabel="Create Project"
          onAction={openCreate}
        />
      );
    }
    return (
      <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
        {list.map((p) => (
          <ProjectCard
            key={p.id}
            project={p}
            onOpenDetail={(id) => navigate(`/projects/${id}`)}
            onEdit={openEdit}
          />
        ))}
      </SimpleGrid>
    );
  };

  return (
    <Stack spacing={5}>
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Projects</Heading>
          <Text fontSize="sm" color="gray.600">
            Track ongoing, upcoming, and completed Foundation projects.
          </Text>
        </Box>
        <Button size="sm" leftIcon={<PlusCircle size={16} />} onClick={openCreate}>
          Create Project
        </Button>
      </Flex>

      <Tabs colorScheme="blue" variant="enclosed">
        <TabList>
          <Tab>All ({projects.length})</Tab>
          <Tab>Ongoing ({ongoing.length})</Tab>
          <Tab>Completed ({completed.length})</Tab>
          <Tab>Upcoming / On Hold ({upcoming.length})</Tab>
        </TabList>
        <TabPanels>
          <TabPanel px={0}>{renderGrid(projects, 'No projects yet')}</TabPanel>
          <TabPanel px={0}>{renderGrid(ongoing, 'No ongoing projects')}</TabPanel>
          <TabPanel px={0}>{renderGrid(completed, 'No completed projects yet')}</TabPanel>
          <TabPanel px={0}>{renderGrid(upcoming, 'No upcoming or on-hold projects')}</TabPanel>
        </TabPanels>
      </Tabs>

      {/* Create / Edit Project Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="xl">
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleSave}>
          <ModalHeader>{editingProject ? 'Edit Project' : 'Create New Project'}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Project Name</FormLabel>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., RIF Website & Digital Outreach Portal"
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Related Responsibility</FormLabel>
                <Select
                  value={form.responsibilityId}
                  onChange={(e) => setForm((f) => ({ ...f, responsibilityId: e.target.value }))}
                >
                  {responsibilities.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </Select>
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Description</FormLabel>
                <Textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </FormControl>

              <Grid templateColumns="1fr 1fr" gap={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Start Date</FormLabel>
                  <Input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Expected Completion</FormLabel>
                  <Input
                    type="date"
                    value={form.expectedCompletionDate}
                    onChange={(e) => setForm((f) => ({ ...f, expectedCompletionDate: e.target.value }))}
                  />
                </FormControl>
              </Grid>

              <Grid templateColumns="1fr 1fr" gap={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Priority</FormLabel>
                  <Select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </Select>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Status</FormLabel>
                  <Select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                    <option value="NOT_STARTED">Not Started</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="ON_HOLD">On Hold</option>
                  </Select>
                </FormControl>
              </Grid>

              <Box p={3} bg="gray.50" borderRadius="md">
                <Checkbox
                  size="sm"
                  isChecked={form.manualProgressOverride}
                  onChange={(e) => setForm((f) => ({ ...f, manualProgressOverride: e.target.checked }))}
                >
                  Manually override calculated progress percentage
                </Checkbox>
                {form.manualProgressOverride && (
                  <FormControl mt={2}>
                    <FormLabel fontSize="xs">Progress (%)</FormLabel>
                    <NumberInput
                      size="sm"
                      min={0}
                      max={100}
                      value={form.progressPercentage}
                      onChange={(val) => setForm((f) => ({ ...f, progressPercentage: val }))}
                    >
                      <NumberInputField />
                    </NumberInput>
                  </FormControl>
                )}
              </Box>

              {user?.role === 'DIRECTOR' && interns.length > 0 && (
                <FormControl>
                  <FormLabel fontSize="sm">Assign Interns</FormLabel>
                  <Stack spacing={1} maxH="120px" overflowY="auto" p={2} borderWidth="1px" borderRadius="md">
                    {interns.map((intern) => (
                      <Checkbox
                        key={intern.id}
                        size="sm"
                        isChecked={form.assignedInternIds.includes(intern.id)}
                        onChange={(e) => {
                          setForm((f) => ({
                            ...f,
                            assignedInternIds: e.target.checked
                              ? [...f.assignedInternIds, intern.id]
                              : f.assignedInternIds.filter((id) => id !== intern.id)
                          }));
                        }}
                      >
                        {intern.name} ({intern.designation})
                      </Checkbox>
                    ))}
                  </Stack>
                </FormControl>
              )}

              <FormControl>
                <FormLabel fontSize="sm">Project Notes (Optional)</FormLabel>
                <Textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </FormControl>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={saving}>Save Project</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
