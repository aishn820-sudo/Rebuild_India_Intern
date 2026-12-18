import { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Input,
  Stack,
  Text,
  Textarea,
  useToast,
  VStack
} from '@chakra-ui/react';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || ''
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [reviews, setReviews] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.id) {
      api.get(`/reviews/intern/${user.id}`).then((res) => setReviews(res.reviews || [])).catch(() => {});
    }
  }, [user?.id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/users/${user.id}`, profileForm);
      await refreshUser();
      toast({ title: 'Profile updated', status: 'success' });
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, status: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', pwForm);
      toast({ title: 'Password updated', status: 'success' });
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast({ title: 'Password change failed', description: err.message, status: 'error' });
    }
  };

  return (
    <Stack spacing={6} maxW="1000px" mx="auto">
      <Card>
        <CardBody>
          <HStack spacing={4}>
            <Avatar size="lg" name={user?.name} bg="navy.700" color="white" />
            <Box>
              <Heading size="md" color="navy.700">{user?.name}</Heading>
              <Text fontSize="sm" color="gray.600">{user?.designation}</Text>
              <Text fontSize="xs" color="gray.500">
                {user?.email} • Reporting to {user?.reportingTo} • Duration: {user?.internshipDuration}
              </Text>
            </Box>
          </HStack>
        </CardBody>
      </Card>

      <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={5}>
        <Card>
          <CardHeader pb={2}><Heading size="sm" color="navy.700">Personal Details</Heading></CardHeader>
          <CardBody>
            <Stack spacing={3} as="form" onSubmit={handleSaveProfile}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Full Name</FormLabel>
                <Input value={profileForm.name} onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))} />
              </FormControl>
              <FormControl>
                <FormLabel fontSize="sm">Phone</FormLabel>
                <Input value={profileForm.phone} onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))} />
              </FormControl>
              <FormControl>
                <FormLabel fontSize="sm">Bio / Focus Areas</FormLabel>
                <Textarea rows={3} value={profileForm.bio} onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))} />
              </FormControl>
              <Button type="submit" size="sm" isLoading={saving}>Save Profile</Button>
            </Stack>
          </CardBody>
        </Card>

        <Card>
          <CardHeader pb={2}><Heading size="sm" color="navy.700">Change Password</Heading></CardHeader>
          <CardBody>
            <Stack spacing={3} as="form" onSubmit={handleChangePassword}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Current Password</FormLabel>
                <Input type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))} />
              </FormControl>
              <FormControl isRequired>
                <FormLabel fontSize="sm">New Password (min 8 chars)</FormLabel>
                <Input type="password" value={pwForm.newPassword} onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))} />
              </FormControl>
              <Button type="submit" size="sm" variant="outline">Update Password</Button>
            </Stack>
          </CardBody>
        </Card>
      </Grid>

      <Card>
        <CardHeader pb={2}><Heading size="sm" color="navy.700">Director Feedback History</Heading></CardHeader>
        <CardBody>
          {reviews.length === 0 ? (
            <Text fontSize="sm" color="gray.500">No Director feedback recorded yet.</Text>
          ) : (
            <VStack align="stretch" spacing={3}>
              {reviews.map((r) => (
                <Box key={r.id} p={3} bg="gray.50" borderRadius="lg">
                  <HStack justify="space-between" mb={1}>
                    <Text fontSize="xs" fontWeight="700" color="navy.700">
                      {r.reviewer?.name} {r.deliverable ? `• ${r.deliverable.title}` : ''}
                    </Text>
                    <StatusBadge status={r.status} />
                  </HStack>
                  <Text fontSize="sm" color="gray.700">{r.comments}</Text>
                  <Text fontSize="11px" color="gray.400" mt={1}>{formatDate(r.createdAt)}</Text>
                </Box>
              ))}
            </VStack>
          )}
        </CardBody>
      </Card>
    </Stack>
  );
}
