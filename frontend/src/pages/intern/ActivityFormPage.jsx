import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  Divider,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  Heading,
  Input,
  NumberInput,
  NumberInputField,
  Select,
  Stack,
  Text,
  Textarea,
  useToast
} from '@chakra-ui/react';
import { ArrowLeft, Paperclip, Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import { toInputDate } from '../../utils/formatters';

export default function ActivityFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [responsibilities, setResponsibilities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    activityDate: toInputDate(),
    responsibilityId: '',
    taskTitle: '',
    detailedDescription: '',
    workPerformed: '',
    deliverableOutput: '',
    status: 'IN_PROGRESS',
    timeSpentHours: 1,
    learningTakeaways: '',
    challengesFaced: '',
    nextSteps: '',
    projectId: '',
    referenceLinks: ''
  });

  useEffect(() => {
    Promise.all([api.get('/responsibilities'), api.get('/projects')])
      .then(([respData, projData]) => {
        setResponsibilities(respData.responsibilities || []);
        setProjects(projData.projects || []);
      })
      .catch(() => {});

    if (isEdit) {
      api
        .get(`/activities/${id}`)
        .then((res) => {
          const a = res.activity;
          let linksText = '';
          if (a.referenceLinks) {
            try {
              const parsed = JSON.parse(a.referenceLinks);
              linksText = Array.isArray(parsed) ? parsed.join('\n') : a.referenceLinks;
            } catch {
              linksText = a.referenceLinks;
            }
          }
          setForm({
            activityDate: toInputDate(a.activityDate),
            responsibilityId: String(a.responsibilityId),
            taskTitle: a.taskTitle || '',
            detailedDescription: a.detailedDescription || '',
            workPerformed: a.workPerformed || '',
            deliverableOutput: a.deliverableOutput || '',
            status: a.status || 'IN_PROGRESS',
            timeSpentHours: a.timeSpentHours ?? 0,
            learningTakeaways: a.learningTakeaways || '',
            challengesFaced: a.challengesFaced || '',
            nextSteps: a.nextSteps || '',
            projectId: a.projectId ? String(a.projectId) : '',
            referenceLinks: linksText
          });
        })
        .catch((err) => {
          toast({ title: err.message, status: 'error', duration: 4000 });
          navigate('/work-log');
        });
    }
  }, [id, isEdit, navigate, toast]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const linksArray = form.referenceLinks
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        activityDate: form.activityDate,
        responsibilityId: Number(form.responsibilityId),
        taskTitle: form.taskTitle,
        detailedDescription: form.detailedDescription,
        workPerformed: form.workPerformed,
        deliverableOutput: form.deliverableOutput || null,
        status: form.status,
        timeSpentHours: Number(form.timeSpentHours || 0),
        learningTakeaways: form.learningTakeaways || null,
        challengesFaced: form.challengesFaced || null,
        nextSteps: form.nextSteps || null,
        projectId: form.projectId ? Number(form.projectId) : null,
        referenceLinks: linksArray.length > 0 ? linksArray : null
      };

      const res = isEdit
        ? await api.put(`/activities/${id}`, payload)
        : await api.post('/activities', payload);

      const savedId = res.activity.id;

      if (files.length > 0) {
        const fd = new FormData();
        fd.append('activityId', String(savedId));
        for (const f of files) {
          fd.append('files', f);
        }
        await api.post('/attachments/upload', fd);
      }

      toast({
        title: isEdit ? 'Activity updated' : 'Daily activity recorded',
        status: 'success',
        duration: 3000
      });
      navigate(`/activities/${savedId}`);
    } catch (err) {
      toast({
        title: 'Could not save activity',
        description: err.message,
        status: 'error',
        duration: 4000
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={5} maxW="960px" mx="auto">
      <Flex justify="space-between" align="center">
        <Box>
          <Heading size="md" color="navy.700">
            {isEdit ? 'Edit Daily Activity' : 'Add Daily Activity'}
          </Heading>
          <Text fontSize="sm" color="gray.600">
            Record your work under Rebuild India Foundation&apos;s five official responsibilities.
          </Text>
        </Box>
        <Button leftIcon={<ArrowLeft size={16} />} variant="ghost" size="sm" onClick={() => navigate(-1)}>
          Back
        </Button>
      </Flex>

      <Card>
        <CardBody p={{ base: 5, md: 7 }}>
          <Stack spacing={5} as="form" onSubmit={handleSubmit}>
            <Grid templateColumns={{ base: '1fr', md: '1fr 2fr' }} gap={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Activity Date</FormLabel>
                <Input
                  type="date"
                  value={form.activityDate}
                  onChange={(e) => updateField('activityDate', e.target.value)}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Responsibility Category</FormLabel>
                <Select
                  placeholder="Select official responsibility"
                  value={form.responsibilityId}
                  onChange={(e) => updateField('responsibilityId', e.target.value)}
                >
                  {responsibilities.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid templateColumns={{ base: '1fr', md: '2fr 1fr 1fr' }} gap={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Task Title</FormLabel>
                <Input
                  placeholder="e.g., Built CSR outreach tracker & LinkedIn draft"
                  value={form.taskTitle}
                  onChange={(e) => updateField('taskTitle', e.target.value)}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm">Status</FormLabel>
                <Select value={form.status} onChange={(e) => updateField('status', e.target.value)}>
                  <option value="COMPLETED">Completed</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="PENDING">Pending</option>
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">Time Spent (Hours)</FormLabel>
                <NumberInput
                  min={0}
                  max={24}
                  step={0.5}
                  value={form.timeSpentHours}
                  onChange={(val) => updateField('timeSpentHours', val)}
                >
                  <NumberInputField />
                </NumberInput>
              </FormControl>
            </Grid>

            <FormControl isRequired>
              <FormLabel fontSize="sm">Detailed Description</FormLabel>
              <Textarea
                rows={3}
                placeholder="Briefly describe what was done and its purpose..."
                value={form.detailedDescription}
                onChange={(e) => updateField('detailedDescription', e.target.value)}
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="sm">Work Performed</FormLabel>
              <Textarea
                rows={4}
                placeholder="Detailed explanation of steps taken, tools used, and work executed..."
                value={form.workPerformed}
                onChange={(e) => updateField('workPerformed', e.target.value)}
              />
            </FormControl>

            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4}>
              <FormControl>
                <FormLabel fontSize="sm">Deliverable / Output (Optional)</FormLabel>
                <Input
                  placeholder="e.g., Updated landing page, 10 CSR leads list"
                  value={form.deliverableOutput}
                  onChange={(e) => updateField('deliverableOutput', e.target.value)}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">Related Project (Optional)</FormLabel>
                <Select
                  placeholder="None / General Activity"
                  value={form.projectId}
                  onChange={(e) => updateField('projectId', e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Divider />

            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4}>
              <FormControl>
                <FormLabel fontSize="sm">Learning / Key Takeaways (Optional)</FormLabel>
                <Textarea
                  rows={2}
                  placeholder="Insights gained or skills applied..."
                  value={form.learningTakeaways}
                  onChange={(e) => updateField('learningTakeaways', e.target.value)}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">Challenges Faced (Optional)</FormLabel>
                <Textarea
                  rows={2}
                  placeholder="Blockers, technical issues, or dependencies..."
                  value={form.challengesFaced}
                  onChange={(e) => updateField('challengesFaced', e.target.value)}
                />
              </FormControl>
            </Grid>

            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={4}>
              <FormControl>
                <FormLabel fontSize="sm">Next Steps (Optional)</FormLabel>
                <Textarea
                  rows={2}
                  placeholder="Follow-up actions planned..."
                  value={form.nextSteps}
                  onChange={(e) => updateField('nextSteps', e.target.value)}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">Reference Links (Optional)</FormLabel>
                <Textarea
                  rows={2}
                  placeholder="One URL per line (Docs, GitHub, Figma, etc.)"
                  value={form.referenceLinks}
                  onChange={(e) => updateField('referenceLinks', e.target.value)}
                />
              </FormControl>
            </Grid>

            <FormControl>
              <FormLabel fontSize="sm">
                <Flex align="center" gap={2}>
                  <Paperclip size={15} />
                  <Text>Attachments / Evidence (Optional)</Text>
                </Flex>
              </FormLabel>
              <Input
                type="file"
                multiple
                p={1}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
              <FormHelperText fontSize="xs">
                Allowed: PDF, DOCX, XLSX, PPTX, Images, TXT, CSV (max 10 MB per file).
              </FormHelperText>
            </FormControl>

            <Flex justify="flex-end" gap={3} pt={2}>
              <Button variant="ghost" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button type="submit" leftIcon={<Save size={16} />} isLoading={saving} loadingText="Saving...">
                {isEdit ? 'Update Activity' : 'Save Daily Activity'}
              </Button>
            </Flex>
          </Stack>
        </CardBody>
      </Card>
    </Stack>
  );
}
