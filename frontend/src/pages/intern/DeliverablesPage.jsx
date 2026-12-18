import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Input,
  Link,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Stack,
  Text,
  Textarea,
  useDisclosure,
  useToast,
  VStack
} from '@chakra-ui/react';
import { Download, ExternalLink, FileCheck, PlusCircle } from 'lucide-react';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function DeliverablesPage() {
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [deliverables, setDeliverables] = useState([]);
  const [responsibilities, setResponsibilities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [files, setFiles] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    responsibilityId: '',
    projectId: '',
    externalLink: '',
    submissionStatus: 'SUBMITTED'
  });

  const loadData = useCallback(async () => {
    try {
      const [delivRes, respRes, projRes] = await Promise.all([
        api.get('/deliverables'),
        api.get('/responsibilities'),
        api.get('/projects')
      ]);
      setDeliverables(delivRes.deliverables || []);
      setResponsibilities(respRes.responsibilities || []);
      setProjects(projRes.projects || []);
    } catch (err) {
      toast({ title: 'Failed to load deliverables', description: err.message, status: 'error' });
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setFiles([]);
    setForm({
      title: '',
      description: '',
      responsibilityId: responsibilities[0]?.id ? String(responsibilities[0].id) : '',
      projectId: '',
      externalLink: '',
      submissionStatus: 'SUBMITTED'
    });
    onOpen();
  };

  const openEdit = (d) => {
    setEditing(d);
    setFiles([]);
    setForm({
      title: d.title,
      description: d.description,
      responsibilityId: String(d.responsibilityId),
      projectId: d.projectId ? String(d.projectId) : '',
      externalLink: d.externalLink || '',
      submissionStatus: d.submissionStatus
    });
    onOpen();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        responsibilityId: Number(form.responsibilityId),
        projectId: form.projectId ? Number(form.projectId) : null,
        externalLink: form.externalLink || null,
        submissionStatus: form.submissionStatus
      };

      const res = editing
        ? await api.put(`/deliverables/${editing.id}`, payload)
        : await api.post('/deliverables', payload);

      const savedId = res.deliverable.id;
      if (files.length > 0) {
        const fd = new FormData();
        fd.append('deliverableId', String(savedId));
        for (const f of files) {
          fd.append('files', f);
        }
        await api.post('/attachments/upload', fd);
      }

      toast({
        title: editing ? 'Deliverable updated' : 'Deliverable submitted',
        status: 'success'
      });
      onClose();
      loadData();
    } catch (err) {
      toast({ title: 'Could not save deliverable', description: err.message, status: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={5}>
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Deliverables</Heading>
          <Text fontSize="sm" color="gray.600">
            Submit completed work outputs, attach evidence, and track Director review feedback.
          </Text>
        </Box>
        <Button size="sm" leftIcon={<PlusCircle size={16} />} onClick={openCreate}>
          Submit Deliverable
        </Button>
      </Flex>

      {deliverables.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No deliverables submitted yet"
          description="Submit your first deliverable with supporting documents or links for Director review."
          actionLabel="Submit Deliverable"
          onAction={openCreate}
        />
      ) : (
        <VStack align="stretch" spacing={4}>
          {deliverables.map((d) => (
            <Card key={d.id}>
              <CardBody>
                <Flex justify="space-between" align="flex-start" flexWrap="wrap" gap={3}>
                  <Box flex="1" minW="240px">
                    <HStack spacing={2} mb={1} flexWrap="wrap">
                      <Heading size="sm" color="navy.700">{d.title}</Heading>
                      <StatusBadge status={d.directorReviewStatus} />
                    </HStack>
                    <Text fontSize="xs" color="gray.500" mb={2}>
                      {d.responsibility?.name}
                      {d.project ? ` • Project: ${d.project.name}` : ''}
                      {d.submissionDate ? ` • Submitted: ${formatDate(d.submissionDate)}` : ''}
                    </Text>
                    <Text fontSize="sm" color="gray.700" mb={3}>
                      {d.description}
                    </Text>

                    <HStack spacing={3} flexWrap="wrap">
                      {d.externalLink && (
                        <Link href={d.externalLink} isExternal fontSize="xs" color="blue.600" display="flex" alignItems="center" gap={1}>
                          External Link <ExternalLink size={12} />
                        </Link>
                      )}
                      {d.attachments?.map((att) => (
                        <Button
                          key={att.id}
                          size="xs"
                          variant="outline"
                          leftIcon={<Download size={12} />}
                          onClick={() => api.download(`/attachments/${att.id}/download`, att.originalName)}
                        >
                          {att.originalName}
                        </Button>
                      ))}
                    </HStack>

                    {d.directorComments && (
                      <Box mt={3} p={3} bg="blue.50" borderRadius="md" borderLeft="3px solid" borderColor="navy.700">
                        <Text fontSize="xs" fontWeight="700" color="navy.700">
                          Director Feedback
                        </Text>
                        <Text fontSize="xs" color="gray.700" mt={0.5}>
                          {d.directorComments}
                        </Text>
                      </Box>
                    )}
                  </Box>

                  <Button size="xs" variant="outline" onClick={() => openEdit(d)}>
                    Edit / Resubmit
                  </Button>
                </Flex>
              </CardBody>
            </Card>
          ))}
        </VStack>
      )}

      <Modal isOpen={isOpen} onClose={onClose} size="xl">
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleSave}>
          <ModalHeader>{editing ? 'Update Deliverable' : 'Submit Deliverable'}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Deliverable Title</FormLabel>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., SIRI Programme Digital Toolkit v1"
                />
              </FormControl>

              <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={3}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Responsibility Category</FormLabel>
                  <Select
                    value={form.responsibilityId}
                    onChange={(e) => setForm((f) => ({ ...f, responsibilityId: e.target.value }))}
                  >
                    {responsibilities.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </Select>
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="sm">Related Project (Optional)</FormLabel>
                  <Select
                    placeholder="None"
                    value={form.projectId}
                    onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Description</FormLabel>
                <Textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </FormControl>

              <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={3}>
                <FormControl>
                  <FormLabel fontSize="sm">External Link (Optional)</FormLabel>
                  <Input
                    value={form.externalLink}
                    onChange={(e) => setForm((f) => ({ ...f, externalLink: e.target.value }))}
                    placeholder="https://..."
                  />
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="sm">Submission Status</FormLabel>
                  <Select
                    value={form.submissionStatus}
                    onChange={(e) => setForm((f) => ({ ...f, submissionStatus: e.target.value }))}
                  >
                    <option value="NOT_SUBMITTED">Draft (Not Submitted)</option>
                    <option value="SUBMITTED">Submit for Review</option>
                  </Select>
                </FormControl>
              </Grid>

              <FormControl>
                <FormLabel fontSize="sm">Attach Evidence Files (Optional)</FormLabel>
                <Input
                  type="file"
                  multiple
                  p={1}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                />
              </FormControl>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={saving}>Save Deliverable</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
