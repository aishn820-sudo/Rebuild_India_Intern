import { useCallback, useEffect, useState } from 'react';
import {
  Avatar,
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
  Textarea,
  useToast,
  VStack
} from '@chakra-ui/react';
import { ArrowLeft, MessageSquarePlus } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

export default function InternDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [intern, setIntern] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [userRes, dashRes, actRes, projRes, delivRes, revRes] = await Promise.all([
        api.get(`/users/${id}`),
        api.get(`/dashboard/intern?internId=${id}`),
        api.get(`/activities?internId=${id}&limit=25`),
        api.get(`/projects?internId=${id}`),
        api.get(`/deliverables?internId=${id}`),
        api.get(`/reviews/intern/${id}`)
      ]);
      setIntern(userRes.user);
      setDashboard(dashRes);
      setActivities(actRes.activities || []);
      setProjects(projRes.projects || []);
      setDeliverables(delivRes.deliverables || []);
      setReviews(revRes.reviews || []);
    } catch (err) {
      toast({ title: 'Could not load intern profile', description: err.message, status: 'error' });
      navigate('/director/interns');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setSubmittingFeedback(true);
    try {
      await api.post(`/reviews/intern/${id}`, { comments: feedbackText });
      toast({ title: 'Feedback sent to intern', status: 'success' });
      setFeedbackText('');
      loadAll();
    } catch (err) {
      toast({ title: 'Failed to post feedback', description: err.message, status: 'error' });
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading) return <Skeleton h="400px" borderRadius="xl" />;
  if (!intern) return null;

  const kpis = dashboard?.kpis || {};
  const dist = dashboard?.responsibilityDistribution || [];

  return (
    <Stack spacing={6}>
      <Flex justify="space-between" align="center">
        <Button leftIcon={<ArrowLeft size={16} />} variant="ghost" size="sm" onClick={() => navigate('/director/interns')}>
          Back to Interns
        </Button>
        <Button size="sm" variant="outline" onClick={() => navigate(`/reports?internId=${id}`)}>
          View Full Reports
        </Button>
      </Flex>

      {/* Profile Header */}
      <Card>
        <CardBody>
          <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={4}>
            <HStack spacing={4}>
              <Avatar size="lg" name={intern.name} bg="navy.700" color="white" />
              <Box>
                <Heading size="md" color="navy.700">{intern.name}</Heading>
                <Text fontSize="sm" color="gray.600">{intern.designation}</Text>
                <Text fontSize="xs" color="gray.500">
                  {intern.email} • Reporting to {intern.reportingTo} • Duration: {intern.internshipDuration}
                </Text>
              </Box>
            </HStack>
            <SimpleGrid columns={4} gap={4} textAlign="center">
              <Box>
                <Text fontSize="lg" fontWeight="700" color="navy.700">{kpis.totalActivities || 0}</Text>
                <Text fontSize="xs" color="gray.500">Activities</Text>
              </Box>
              <Box>
                <Text fontSize="lg" fontWeight="700" color="green.600">{kpis.completedActivities || 0}</Text>
                <Text fontSize="xs" color="gray.500">Completed</Text>
              </Box>
              <Box>
                <Text fontSize="lg" fontWeight="700" color="blue.600">{kpis.activeProjects || 0}</Text>
                <Text fontSize="xs" color="gray.500">Projects</Text>
              </Box>
              <Box>
                <Text fontSize="lg" fontWeight="700" color="purple.600">{kpis.deliverablesSubmitted || 0}</Text>
                <Text fontSize="xs" color="gray.500">Deliverables</Text>
              </Box>
            </SimpleGrid>
          </Flex>
        </CardBody>
      </Card>

      {/* Responsibility Chart + Director Feedback Form */}
      <Grid templateColumns={{ base: '1fr', lg: '3fr 2fr' }} gap={5}>
        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">Responsibility-Wise Activity Distribution</Heading>
          </CardHeader>
          <CardBody>
            <Box h="240px">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dist} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={180} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F2942" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">Add Director Feedback</Heading>
          </CardHeader>
          <CardBody>
            <Stack spacing={3} as="form" onSubmit={handleAddFeedback}>
              <Textarea
                rows={4}
                placeholder="Write review notes, guidance, or appreciation for this intern..."
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
              />
              <Button
                type="submit"
                size="sm"
                leftIcon={<MessageSquarePlus size={15} />}
                isLoading={submittingFeedback}
              >
                Post Feedback
              </Button>
            </Stack>
          </CardBody>
        </Card>
      </Grid>

      {/* Activity Timeline + Projects */}
      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={5}>
        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">Daily Activity Timeline</Heading>
          </CardHeader>
          <CardBody>
            {activities.length === 0 ? (
              <Text fontSize="sm" color="gray.500">No activities logged yet.</Text>
            ) : (
              <VStack align="stretch" spacing={2.5} maxH="340px" overflowY="auto">
                {activities.map((a) => (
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
                        {formatDate(a.activityDate)} • {a.responsibility?.name} • {a.timeSpentHours}h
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
            <Heading size="sm" color="navy.700">Projects ({projects.length}) & Deliverables ({deliverables.length})</Heading>
          </CardHeader>
          <CardBody>
            <VStack align="stretch" spacing={3} maxH="340px" overflowY="auto">
              {projects.map((p) => (
                <Box key={p.id} p={2.5} borderWidth="1px" borderColor="gray.100" borderRadius="md">
                  <Flex justify="space-between" mb={1}>
                    <Text fontSize="sm" fontWeight="600" color="navy.700">{p.name}</Text>
                    <StatusBadge status={p.status} />
                  </Flex>
                  <Progress value={p.progressPercentage} size="xs" colorScheme="blue" borderRadius="full" />
                </Box>
              ))}
              {projects.length === 0 && deliverables.length === 0 && (
                <Text fontSize="sm" color="gray.500">No projects or deliverables yet.</Text>
              )}
            </VStack>
          </CardBody>
        </Card>
      </Grid>

      {/* Feedback History */}
      <Card>
        <CardHeader pb={2}>
          <Heading size="sm" color="navy.700">Feedback & Review History</Heading>
        </CardHeader>
        <CardBody>
          {reviews.length === 0 ? (
            <Text fontSize="sm" color="gray.500">No feedback notes recorded yet.</Text>
          ) : (
            <VStack align="stretch" spacing={3}>
              {reviews.map((rev) => (
                <Box key={rev.id} p={3} bg="gray.50" borderRadius="lg">
                  <Flex justify="space-between" mb={1}>
                    <Text fontSize="xs" fontWeight="700" color="navy.700">
                      {rev.reviewer?.name} {rev.deliverable ? `• ${rev.deliverable.title}` : ''}
                    </Text>
                    <StatusBadge status={rev.status} />
                  </Flex>
                  <Text fontSize="sm" color="gray.700">{rev.comments}</Text>
                  <Text fontSize="11px" color="gray.400" mt={1}>{formatDate(rev.createdAt)}</Text>
                </Box>
              ))}
            </VStack>
          )}
        </CardBody>
      </Card>
    </Stack>
  );
}
