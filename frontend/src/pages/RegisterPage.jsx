import { useState } from 'react';
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Card,
  CardBody,
  Container,
  Divider,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  Heading,
  IconButton,
  Image,
  Input,
  InputGroup,
  InputRightElement,
  Link,
  Stack,
  Text,
  useColorMode,
  useColorModeValue,
  useToast
} from '@chakra-ui/react';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import rebuildIndiaBanner from '../assets/Rebuild_India.png';

export default function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { colorMode, toggleColorMode } = useColorMode();
  const pageBg = useColorModeValue('#F7F8FA', '#071422');
  const headingColor = useColorModeValue('#0D3B66', '#F7FAFC');
  const labelColor = useColorModeValue('gray.700', 'gray.200');
  const subTextColor = useColorModeValue('gray.600', 'gray.400');
  const linkColor = useColorModeValue('#0D3B66', '#F59E0B');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    college: '',
    designation: 'Technology & Digital Outreach Intern',
    internshipStartDate: '',
    phone: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/register', {
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        confirmPassword: form.confirmPassword,
        college: form.college,
        designation: form.designation,
        internshipStartDate: form.internshipStartDate,
        phone: form.phone || null
      });

      toast({
        title: 'Registration successful',
        description: res.message,
        status: 'success',
        duration: 4000
      });

      navigate('/login', {
        replace: true,
        state: {
          registrationMessage: res.message
        }
      });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex minH="100vh" bg={pageBg} align="center" justify="center" px={4} py={8} position="relative">
      <IconButton
        position="fixed"
        top={4}
        right={4}
        icon={colorMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        variant="ghost"
        aria-label="Toggle color mode"
        onClick={toggleColorMode}
      />

      <Container maxW="580px" p={0}>
        <Card overflow="hidden" shadow="xl">
          {/* Official Foundation Letterhead Banner */}
          <Box bg="white" px={{ base: 4, sm: 6 }} pt={5} pb={3} textAlign="center">
            <Image
              src={rebuildIndiaBanner}
              alt="Rebuild India Foundation"
              w="100%"
              h="auto"
              objectFit="contain"
              mx="auto"
              display="block"
            />
          </Box>

          <Divider />

          <CardBody px={{ base: 6, sm: 8 }} py={7}>
            <Stack spacing={4} as="form" onSubmit={handleSubmit}>
              <Box>
                <Heading size="md" color={headingColor}>
                  Intern Registration
                </Heading>
                <Text fontSize="xs" color={subTextColor} mt={1}>
                  Create your intern account to start logging daily activities and projects.
                </Text>
              </Box>

              {error && (
                <Alert status="error" borderRadius="lg" fontSize="sm" variant="left-accent">
                  <AlertIcon />
                  {error}
                </Alert>
              )}

              <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>Full Name</FormLabel>
                  <Input
                    placeholder="Your full name"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>Email Address</FormLabel>
                  <Input
                    type="email"
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                  />
                </FormControl>
              </Grid>

              <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>Password</FormLabel>
                  <InputGroup>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min 8 chars, letters & numbers"
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                    />
                    <InputRightElement>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        icon={showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        onClick={() => setShowPassword((v) => !v)}
                      />
                    </InputRightElement>
                  </InputGroup>
                  <FormHelperText fontSize="xs">At least 8 characters with letters and numbers.</FormHelperText>
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>Confirm Password</FormLabel>
                  <InputGroup>
                    <Input
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={(e) => updateField('confirmPassword', e.target.value)}
                    />
                    <InputRightElement>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        aria-label={showConfirm ? 'Hide password' : 'Show password'}
                        icon={showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                        onClick={() => setShowConfirm((v) => !v)}
                      />
                    </InputRightElement>
                  </InputGroup>
                </FormControl>
              </Grid>

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>College / University</FormLabel>
                <Input
                  placeholder="Institution name"
                  value={form.college}
                  onChange={(e) => updateField('college', e.target.value)}
                />
              </FormControl>

              <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>Designation</FormLabel>
                  <Input
                    value={form.designation}
                    onChange={(e) => updateField('designation', e.target.value)}
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>Internship Start Date</FormLabel>
                  <Input
                    type="date"
                    value={form.internshipStartDate}
                    onChange={(e) => updateField('internshipStartDate', e.target.value)}
                  />
                </FormControl>
              </Grid>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>Phone Number (Optional)</FormLabel>
                <Input
                  type="tel"
                  placeholder="+91 ..."
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                />
              </FormControl>

              <Button
                type="submit"
                size="md"
                h="44px"
                fontWeight="600"
                isLoading={submitting}
                loadingText="Creating account..."
              >
                Create Account
              </Button>

              <Text fontSize="sm" color={subTextColor} textAlign="center" pt={1}>
                Already have an account?{' '}
                <Link as={RouterLink} to="/login" color={linkColor} fontWeight="600">
                  Sign in here
                </Link>
              </Text>
            </Stack>
          </CardBody>
        </Card>
      </Container>
    </Flex>
  );
}
