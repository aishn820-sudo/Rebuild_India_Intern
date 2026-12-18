import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  Input,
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
import { api } from '../../services/api';

export default function SettingsPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/audit-logs?limit=40')
      .then((res) => setLogs(res.logs || []))
      .catch(() => {});
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/auth/change-password', pwForm);
      toast({ title: 'Password updated', status: 'success' });
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast({ title: 'Could not change password', description: err.message, status: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="md" color="navy.700">Settings & Audit Trail</Heading>
        <Text fontSize="sm" color="gray.600">Manage security settings and inspect system audit logs.</Text>
      </Box>

      <Grid templateColumns={{ base: '1fr', lg: '1fr 2fr' }} gap={5}>
        <Card>
          <CardHeader pb={2}>
            <Heading size="sm" color="navy.700">Change Password</Heading>
          </CardHeader>
          <CardBody>
            <Stack spacing={3} as="form" onSubmit={handlePasswordChange}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Current Password</FormLabel>
                <Input
                  type="password"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
                />
              </FormControl>
              <FormControl isRequired>
                <FormLabel fontSize="sm">New Password (min 8 chars)</FormLabel>
                <Input
                  type="password"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                />
              </FormControl>
              <Button type="submit" size="sm" isLoading={saving}>Update Password</Button>
            </Stack>
          </CardBody>
        </Card>

        <Card overflow="hidden">
          <CardHeader borderBottom="1px solid" borderColor="gray.100">
            <Heading size="sm" color="navy.700">System Audit Trail</Heading>
          </CardHeader>
          <CardBody p={0}>
            <Box overflowX="auto" maxH="400px" overflowY="auto">
              <Table size="sm">
                <Thead bg="gray.50">
                  <Tr>
                    <Th>Time</Th>
                    <Th>User</Th>
                    <Th>Action</Th>
                    <Th>Summary</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {logs.map((l) => (
                    <Tr key={l.id}>
                      <Td fontSize="xs" whiteSpace="nowrap">{new Date(l.createdAt).toLocaleString('en-IN')}</Td>
                      <Td fontSize="xs" fontWeight="600">{l.user?.name || 'System'}</Td>
                      <Td fontSize="xs">{l.action}</Td>
                      <Td fontSize="xs" color="gray.600">{l.summary}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          </CardBody>
        </Card>
      </Grid>
    </Stack>
  );
}
