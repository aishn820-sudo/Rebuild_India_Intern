import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  HStack,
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
import { Download, ExternalLink, FileCheck } from 'lucide-react';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function DeliverablesReviewPage() {
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [deliverables, setDeliverables] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'APPROVED', comments: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadDeliverables = useCallback(async () => {
    try {
      const q = statusFilter ? `?reviewStatus=${statusFilter}` : '';
      const res = await api.get(`/deliverables${q}`);
      setDeliverables(res.deliverables || []);
    } catch (err) {
      toast({ title: 'Failed to load deliverables', description: err.message, status: 'error' });
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadDeliverables();
  }, [loadDeliverables]);

  const openReviewModal = (d) => {
    setSelected(d);
    setReviewForm({
      status: d.directorReviewStatus === 'APPROVED' ? 'APPROVED' : 'APPROVED',
      comments: ''
    });
    onOpen();
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await api.post(`/deliverables/${selected.id}/review`, reviewForm);
      toast({ title: 'Review submitted', status: 'success' });
      onClose();
      loadDeliverables();
    } catch (err) {
      toast({ title: 'Review failed', description: err.message, status: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Stack spacing={5}>
      <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Deliverables & Reviews</Heading>
          <Text fontSize="sm" color="gray.600">Review intern submissions, inspect evidence, and provide feedback.</Text>
        </Box>
        <Select
          size="sm"
          w="220px"
          bg="white"
          placeholder="All Review Statuses"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="SUBMITTED">Submitted</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="APPROVED">Approved</option>
          <option value="CHANGES_REQUESTED">Changes Requested</option>
          <option value="NOT_SUBMITTED">Not Submitted</option>
        </Select>
      </Flex>

      {deliverables.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No deliverables found"
          description="Deliverables submitted by interns will appear here for your review."
        />
      ) : (
        <VStack align="stretch" spacing={4}>
          {deliverables.map((d) => (
            <Card key={d.id}>
              <CardBody>
                <Flex justify="space-between" align="flex-start" flexWrap="wrap" gap={3}>
                  <Box flex="1" minW="260px">
                    <HStack spacing={2} mb={1} flexWrap="wrap">
                      <Heading size="sm" color="navy.700">{d.title}</Heading>
                      <StatusBadge status={d.directorReviewStatus} />
                    </HStack>
                    <Text fontSize="xs" color="gray.500" mb={2}>
                      Intern: <strong>{d.intern?.name}</strong> • {d.responsibility?.name}
                      {d.project ? ` • Project: ${d.project.name}` : ''}
                      {d.submissionDate ? ` • Submitted: ${formatDate(d.submissionDate)}` : ''}
                    </Text>
                    <Text fontSize="sm" color="gray.700" mb={3}>{d.description}</Text>

                    <HStack spacing={3} flexWrap="wrap" mb={2}>
                      {d.externalLink && (
                        <Link href={d.externalLink} isExternal fontSize="xs" color="blue.600" display="flex" alignItems="center" gap={1}>
                          Open Link <ExternalLink size={12} />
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

                    {d.reviews?.length > 0 && (
                      <Box mt={2} p={2.5} bg="gray.50" borderRadius="md">
                        <Text fontSize="xs" fontWeight="700" color="navy.700" mb={1}>
                          Review History ({d.reviews.length})
                        </Text>
                        {d.reviews.slice(0, 3).map((r) => (
                          <Text key={r.id} fontSize="xs" color="gray.600">
                            • [{r.status}] {r.comments} ({formatDate(r.createdAt)})
                          </Text>
                        ))}
                      </Box>
                    )}
                  </Box>

                  <Button size="sm" onClick={() => openReviewModal(d)}>
                    Review
                  </Button>
                </Flex>
              </CardBody>
            </Card>
          ))}
        </VStack>
      )}

      <Modal isOpen={isOpen} onClose={onClose} size="lg">
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleSubmitReview}>
          <ModalHeader>Review Deliverable: {selected?.title}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Decision</FormLabel>
                <Select
                  value={reviewForm.status}
                  onChange={(e) => setReviewForm((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="APPROVED">Approved</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="CHANGES_REQUESTED">Changes Requested</option>
                  <option value="COMMENT">Comment Only</option>
                </Select>
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Director Comments</FormLabel>
                <Textarea
                  rows={4}
                  placeholder="Provide clear feedback or approval notes..."
                  value={reviewForm.comments}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comments: e.target.value }))}
                />
              </FormControl>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={submitting}>Submit Review</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
