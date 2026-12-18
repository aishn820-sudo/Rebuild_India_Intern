import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Stack,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useDisclosure,
  useToast,
  VStack
} from '@chakra-ui/react';
import { Check, KeyRound, UserPlus, X } from 'lucide-react';
import { api } from '../../services/api';
import { formatDate } from '../../utils/formatters';

export default function AdministrationPage() {
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const {
    isOpen: isResetOpen,
    onOpen: onResetOpen,
    onClose: onResetClose
  } = useDisclosure();

  const [users, setUsers] = useState([]);
  const [responsibilities, setResponsibilities] = useState([]);
  const [creating, setCreating] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'INTERN',
    designation: 'Technology & Digital Outreach Intern',
    reportingTo: 'Bharath GC, Executive Director',
    internshipDuration: '1 year',
    startDate: ''
  });

  const loadData = useCallback(async () => {
    try {
      const [uRes, rRes] = await Promise.all([api.get('/users'), api.get('/responsibilities')]);
      setUsers(uRes.users || []);
      setResponsibilities(rRes.responsibilities || []);
    } catch (err) {
      toast({ title: 'Failed to load admin data', description: err.message, status: 'error' });
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/users', form);
      toast({ title: 'Account created successfully', status: 'success' });
      onClose();
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'INTERN',
        designation: 'Technology & Digital Outreach Intern',
        reportingTo: 'Bharath GC, Executive Director',
        internshipDuration: '1 year',
        startDate: ''
      });
      loadData();
    } catch (err) {
      toast({ title: 'Could not create account', description: err.message, status: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (u) => {
    try {
      await api.patch(`/users/${u.id}`, { isActive: !u.isActive });
      toast({ title: `${u.name} ${u.isActive ? 'deactivated' : 'activated'}`, status: 'info' });
      loadData();
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, status: 'error' });
    }
  };

  const openResetPassword = (u) => {
    setResetTarget(u);
    setNewPassword('');
    onResetOpen();
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    try {
      await api.patch(`/users/${resetTarget.id}`, { password: newPassword });
      toast({ title: `Password reset for ${resetTarget.name}`, status: 'success' });
      onResetClose();
    } catch (err) {
      toast({ title: 'Password reset failed', description: err.message, status: 'error' });
    } finally {
      setResetting(false);
    }
  };

  const handleApprove = async (u) => {
    try {
      await api.post(`/users/${u.id}/approve`, {});
      toast({ title: `${u.name} approved and activated`, status: 'success' });
      loadData();
    } catch (err) {
      toast({ title: 'Approval failed', description: err.message, status: 'error' });
    }
  };

  const handleReject = async (u) => {
    try {
      await api.post(`/users/${u.id}/reject`, {});
      toast({ title: `${u.name} registration rejected`, status: 'info' });
      loadData();
    } catch (err) {
      toast({ title: 'Rejection failed', description: err.message, status: 'error' });
    }
  };

  const pendingUsers = users.filter((u) => u.accountStatus === 'PENDING_APPROVAL');

  return (
    <Stack spacing={6}>
      <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Administration</Heading>
          <Text fontSize="sm" color="gray.600">
            Provision intern accounts and review official Foundation responsibility categories.
          </Text>
        </Box>
        <Button size="sm" leftIcon={<UserPlus size={16} />} onClick={onOpen}>
          Create User Account
        </Button>
      </Flex>

      {pendingUsers.length > 0 && (
        <Card overflow="hidden" borderColor="orange.300" borderWidth="1px">
          <CardHeader bg="orange.50" borderBottom="1px solid" borderColor="orange.200">
            <Heading size="sm" color="orange.800">
              Pending Intern Registrations ({pendingUsers.length})
            </Heading>
          </CardHeader>
          <CardBody p={0}>
            <Box overflowX="auto">
              <Table size="sm">
                <Thead bg="gray.50">
                  <Tr>
                    <Th>Full Name</Th>
                    <Th>Email</Th>
                    <Th>College / University</Th>
                    <Th>Designation</Th>
                    <Th>Start Date</Th>
                    <Th>Phone</Th>
                    <Th textAlign="right">Decision</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {pendingUsers.map((u) => (
                    <Tr key={u.id}>
                      <Td fontWeight="600" color="navy.700">{u.name}</Td>
                      <Td fontSize="xs">{u.email}</Td>
                      <Td fontSize="xs">{u.college || '—'}</Td>
                      <Td fontSize="xs">{u.designation}</Td>
                      <Td fontSize="xs">{formatDate(u.startDate)}</Td>
                      <Td fontSize="xs">{u.phone || '—'}</Td>
                      <Td textAlign="right">
                        <Button
                          size="xs"
                          colorScheme="green"
                          leftIcon={<Check size={12} />}
                          mr={2}
                          onClick={() => handleApprove(u)}
                        >
                          Approve
                        </Button>
                        <Button
                          size="xs"
                          colorScheme="red"
                          variant="outline"
                          leftIcon={<X size={12} />}
                          onClick={() => handleReject(u)}
                        >
                          Reject
                        </Button>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          </CardBody>
        </Card>
      )}

      <Card overflow="hidden">
        <CardHeader borderBottom="1px solid" borderColor="gray.100">
          <Heading size="sm" color="navy.700">User Accounts ({users.length})</Heading>
        </CardHeader>
        <CardBody p={0}>
          <Box overflowX="auto">
            <Table size="sm">
              <Thead bg="gray.50">
                <Tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Role</Th>
                  <Th>Designation</Th>
                  <Th>Approval</Th>
                  <Th>Status</Th>
                  <Th textAlign="right">Action</Th>
                </Tr>
              </Thead>
              <Tbody>
                {users.map((u) => (
                  <Tr key={u.id}>
                    <Td fontWeight="600" color="navy.700">{u.name}</Td>
                    <Td fontSize="xs">{u.email}</Td>
                    <Td>
                      <Badge colorScheme={u.role === 'DIRECTOR' ? 'purple' : 'blue'}>{u.role}</Badge>
                    </Td>
                    <Td fontSize="xs" color="gray.600">{u.designation}</Td>
                    <Td>
                      <Badge
                        colorScheme={
                          u.accountStatus === 'APPROVED'
                            ? 'green'
                            : u.accountStatus === 'REJECTED'
                            ? 'red'
                            : 'orange'
                        }
                      >
                        {u.accountStatus}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge colorScheme={u.isActive ? 'green' : 'red'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </Td>
                    <Td textAlign="right">
                      <Button
                        size="xs"
                        variant="ghost"
                        leftIcon={<KeyRound size={12} />}
                        mr={2}
                        onClick={() => openResetPassword(u)}
                      >
                        Reset Password
                      </Button>
                      <Button size="xs" variant="outline" onClick={() => toggleActive(u)}>
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
        </CardBody>
      </Card>

      <Card>
        <CardHeader pb={2}>
          <Heading size="sm" color="navy.700">Official Internship Responsibilities (Seeded)</Heading>
        </CardHeader>
        <CardBody>
          <VStack align="stretch" spacing={3}>
            {responsibilities.map((r) => (
              <Box key={r.id} p={3} borderWidth="1px" borderColor="gray.200" borderRadius="lg">
                <Text fontSize="sm" fontWeight="700" color="navy.700">
                  {r.sortOrder}. {r.name}
                </Text>
                <Text fontSize="xs" color="gray.600" mt={1}>
                  {r.description}
                </Text>
              </Box>
            ))}
          </VStack>
        </CardBody>
      </Card>

      <Modal isOpen={isOpen} onClose={onClose} size="lg">
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleCreateUser}>
          <ModalHeader>Create Intern / Director Account</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={3.5}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Full Name</FormLabel>
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </FormControl>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Email</FormLabel>
                <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </FormControl>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Initial Password (min 8 chars)</FormLabel>
                <Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
              </FormControl>
              <Grid templateColumns="1fr 1fr" gap={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Role</FormLabel>
                  <Select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                    <option value="INTERN">Intern</option>
                    <option value="DIRECTOR">Director / Admin</option>
                  </Select>
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Duration</FormLabel>
                  <Input value={form.internshipDuration} onChange={(e) => setForm((f) => ({ ...f, internshipDuration: e.target.value }))} />
                </FormControl>
              </Grid>
              <FormControl>
                <FormLabel fontSize="sm">Designation</FormLabel>
                <Input value={form.designation} onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))} />
              </FormControl>
              <Grid templateColumns="1fr 1fr" gap={3}>
                <FormControl>
                  <FormLabel fontSize="sm">Reporting To</FormLabel>
                  <Input value={form.reportingTo} onChange={(e) => setForm((f) => ({ ...f, reportingTo: e.target.value }))} />
                </FormControl>
                <FormControl>
                  <FormLabel fontSize="sm">Start Date</FormLabel>
                  <Input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} />
                </FormControl>
              </Grid>
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>Cancel</Button>
            <Button type="submit" isLoading={creating}>Create Account</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal isOpen={isResetOpen} onClose={onResetClose} size="md">
        <ModalOverlay />
        <ModalContent as="form" onSubmit={handleResetPassword}>
          <ModalHeader>Reset Password: {resetTarget?.name}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <FormControl isRequired>
              <FormLabel fontSize="sm">New Password (min 8 characters)</FormLabel>
              <Input
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </FormControl>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onResetClose}>Cancel</Button>
            <Button type="submit" isLoading={resetting}>Reset Password</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}
