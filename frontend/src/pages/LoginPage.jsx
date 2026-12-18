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
  FormLabel,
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
  useColorModeValue
} from '@chakra-ui/react';
import { Eye, EyeOff, Lock, Mail, Moon, Sun } from 'lucide-react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import rebuildIndiaBanner from '../assets/Rebuild_India.png';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { colorMode, toggleColorMode } = useColorMode();
  const pageBg = useColorModeValue('#F7F8FA', '#071422');
  const headingColor = useColorModeValue('#0D3B66', '#F7FAFC');
  const labelColor = useColorModeValue('gray.700', 'gray.200');
  const subTextColor = useColorModeValue('gray.600', 'gray.400');
  const linkColor = useColorModeValue('#0D3B66', '#F59E0B');

  const registrationMessage = location.state?.registrationMessage || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'DIRECTOR' ? '/director' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password');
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

      <Container maxW="500px" p={0}>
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
            <Stack spacing={5} as="form" onSubmit={handleSubmit}>
              <Box>
                <Heading size="md" color={headingColor}>
                  Sign in to your account
                </Heading>
                <Text fontSize="xs" color={subTextColor} mt={1}>
                  Internship &amp; Contribution Tracker
                </Text>
              </Box>

              {registrationMessage && (
                <Alert status="success" borderRadius="lg" fontSize="sm" variant="left-accent">
                  <AlertIcon />
                  {registrationMessage}
                </Alert>
              )}

              {error && (
                <Alert status="error" borderRadius="lg" fontSize="sm" variant="left-accent">
                  <AlertIcon />
                  {error}
                </Alert>
              )}

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>
                  Email Address
                </FormLabel>
                <InputGroup>
                  <Input
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    pl={10}
                    h="44px"
                  />
                  <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="gray.400" zIndex={2}>
                    <Mail size={16} />
                  </Box>
                </InputGroup>
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600" color={labelColor}>
                  Password
                </FormLabel>
                <InputGroup>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    pl={10}
                    h="44px"
                  />
                  <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="gray.400" zIndex={2}>
                    <Lock size={16} />
                  </Box>
                  <InputRightElement h="44px">
                    <IconButton
                      size="sm"
                      variant="ghost"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      icon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      onClick={() => setShowPassword((v) => !v)}
                    />
                  </InputRightElement>
                </InputGroup>
              </FormControl>

              <Button
                type="submit"
                size="md"
                h="44px"
                fontWeight="600"
                isLoading={submitting}
                loadingText="Signing in..."
              >
                Sign In
              </Button>

              <Text fontSize="sm" color={subTextColor} textAlign="center" pt={1}>
                Don&apos;t have an account?{' '}
                <Link as={RouterLink} to="/register" color={linkColor} fontWeight="600">
                  Register here.
                </Link>
              </Text>
            </Stack>
          </CardBody>
        </Card>
      </Container>
    </Flex>
  );
}
