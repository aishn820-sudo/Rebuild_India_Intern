import { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  Container,
  Flex,
  Heading,
  HStack,
  IconButton,
  Image,
  SimpleGrid,
  Stack,
  Text,
  VStack,
  useColorMode,
  useColorModeValue
} from '@chakra-ui/react';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileCheck,
  FolderKanban,
  Moon,
  Sun,
  UserCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import rebuildIndiaBanner from '../assets/Rebuild_India.png';

export default function WelcomePage() {
  const navigate = useNavigate();
  const { colorMode, toggleColorMode } = useColorMode();
  const [showcase, setShowcase] = useState(null);

  const pageBg = useColorModeValue('#F7F8FA', '#071422');
  const headerBg = useColorModeValue('#FFFFFF', '#0D2137');
  const borderCol = useColorModeValue('#E2E8F0', 'whiteAlpha.200');
  const headingCol = useColorModeValue('#0D3B66', '#F7FAFC');
  const subTextCol = useColorModeValue('gray.600', 'gray.300');
  const mutedCol = useColorModeValue('gray.500', 'gray.400');

  useEffect(() => {
    api
      .get('/auth/showcase')
      .then((res) => setShowcase(res))
      .catch(() => {});
  }, []);

  const intern = showcase?.intern;
  const stats = showcase?.stats || {
    totalActivities: 0,
    completedActivities: 0,
    activeProjects: 0,
    deliverablesSubmitted: 0
  };
  const responsibilities = showcase?.responsibilities || [];

  return (
    <Box minH="100vh" bg={pageBg}>
      {/* Top Bar */}
      <Flex
        as="header"
        bg={headerBg}
        borderBottom="1px solid"
        borderColor={borderCol}
        px={{ base: 4, md: 8 }}
        h="68px"
        align="center"
        justify="space-between"
        position="sticky"
        top={0}
        zIndex={10}
      >
        <HStack spacing={2.5} minW={0}>
          <Box w="10px" h="10px" borderRadius="full" bg="#E07A16" flexShrink={0} />
          <Text fontSize={{ base: 'xs', md: 'sm' }} fontWeight="700" color={headingCol} noOfLines={1}>
            <Box as="span" display={{ base: 'inline', md: 'none' }}>Rebuild India Foundation</Box>
            <Box as="span" display={{ base: 'none', md: 'inline' }}>Rebuild India Foundation • Internship Portfolio</Box>
          </Text>
        </HStack>

        <HStack spacing={2} flexShrink={0}>
          <IconButton
            size={{ base: 'sm', md: 'md' }}
            icon={colorMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            variant="ghost"
            aria-label="Toggle color mode"
            onClick={toggleColorMode}
          />
          <Button
            size={{ base: 'xs', md: 'sm' }}
            rightIcon={<ArrowRight size={15} />}
            onClick={() => navigate('/dashboard')}
          >
            Open My Dashboard
          </Button>
        </HStack>
      </Flex>

      <Container maxW="1360px" py={{ base: 6, md: 10 }} px={{ base: 4, md: 6 }}>
        <Stack spacing={8}>
          {/* Official Banner + Hero Card */}
          <Card overflow="hidden" shadow="lg">
            <Box bg="white" px={{ base: 4, md: 8 }} py={5} borderBottom="1px solid" borderColor="gray.200">
              <Image
                src={rebuildIndiaBanner}
                alt="Rebuild India Foundation"
                maxH="100px"
                w="auto"
                mx="auto"
                objectFit="contain"
                display="block"
              />
            </Box>

            <CardBody p={{ base: 6, md: 10 }}>
              <Stack spacing={5} align={{ base: 'flex-start', md: 'center' }} textAlign={{ base: 'left', md: 'center' }}>
                <Badge colorScheme="orange" px={3} py={1} borderRadius="full" fontSize="xs">
                  Internship &amp; Contribution Workspace
                </Badge>

                <Heading size="lg" color={headingCol} maxW="820px">
                  N. S. Aishwarya&apos;s Rebuild India Foundation Internship
                </Heading>

                <Text fontSize="md" color={subTextCol} maxW="760px">
                  A live record of daily engineering, AI/ML exploration, CSR digital outreach,
                  programme support (SIRI, ARISE, RIMA), educational content innovation, and
                  research contributions.
                </Text>

                {/* Role Metadata Pills */}
                <HStack spacing={4} flexWrap="wrap" justify={{ base: 'flex-start', md: 'center' }} pt={1}>
                  <HStack spacing={1.5} fontSize="sm" color={subTextCol}>
                    <Briefcase size={15} color="#E07A16" />
                    <Text fontWeight="600">{intern?.designation || 'Technology & Digital Outreach Intern'}</Text>
                  </HStack>
                  <HStack spacing={1.5} fontSize="sm" color={subTextCol}>
                    <UserCheck size={15} color="#136F24" />
                    <Text>Reporting to: <strong>{intern?.reportingTo || 'Bharath GC, Executive Director'}</strong></Text>
                  </HStack>
                  <HStack spacing={1.5} fontSize="sm" color={subTextCol}>
                    <Calendar size={15} color="#0D3B66" />
                    <Text>Duration: <strong>{intern?.internshipDuration || '1 Year'}</strong></Text>
                  </HStack>
                </HStack>

                {/* Primary CTA */}
                <Box pt={2}>
                  <Button
                    size="lg"
                    rightIcon={<ArrowRight size={18} />}
                    onClick={() => navigate('/dashboard')}
                  >
                    Open My Dashboard
                  </Button>
                </Box>
              </Stack>
            </CardBody>
          </Card>

          {/* Live KPI Snapshot */}
          <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4}>
            <Card>
              <CardBody>
                <Flex justify="space-between" align="center">
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color={mutedCol} textTransform="uppercase">
                      Activities Logged
                    </Text>
                    <Heading size="lg" color={headingCol} mt={1}>{stats.totalActivities}</Heading>
                  </Box>
                  <ClipboardList size={22} color="#E07A16" />
                </Flex>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <Flex justify="space-between" align="center">
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color={mutedCol} textTransform="uppercase">
                      Completed Tasks
                    </Text>
                    <Heading size="lg" color={headingCol} mt={1}>{stats.completedActivities}</Heading>
                  </Box>
                  <CheckCircle2 size={22} color="#136F24" />
                </Flex>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <Flex justify="space-between" align="center">
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color={mutedCol} textTransform="uppercase">
                      Active Projects
                    </Text>
                    <Heading size="lg" color={headingCol} mt={1}>{stats.activeProjects}</Heading>
                  </Box>
                  <FolderKanban size={22} color="#1E5B94" />
                </Flex>
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <Flex justify="space-between" align="center">
                  <Box>
                    <Text fontSize="xs" fontWeight="600" color={mutedCol} textTransform="uppercase">
                      Deliverables
                    </Text>
                    <Heading size="lg" color={headingCol} mt={1}>{stats.deliverablesSubmitted}</Heading>
                  </Box>
                  <FileCheck size={22} color="#F59E0B" />
                </Flex>
              </CardBody>
            </Card>
          </SimpleGrid>

          {/* Five Official Internship Responsibilities */}
          <Box>
            <Heading size="md" color={headingCol} mb={1}>
              Official Internship Responsibilities
            </Heading>
            <Text fontSize="sm" color={subTextCol} mb={4}>
              Five core contribution areas defined by Rebuild India Foundation
            </Text>

            <SimpleGrid columns={{ base: 1, md: 2, lg: 5 }} spacing={4}>
              {responsibilities.map((resp) => {
                let points = [];
                try {
                  points = JSON.parse(resp.bulletPoints || '[]');
                } catch {
                  points = [];
                }
                return (
                  <Card key={resp.id} borderTop="3px solid" borderTopColor={resp.color === '#0F2942' ? '#1E5B94' : resp.color}>
                    <CardBody>
                      <Heading size="sm" color={headingCol} mb={2}>
                        {resp.sortOrder}. {resp.name}
                      </Heading>
                      <VStack align="stretch" spacing={1.5}>
                        {points.map((pt, idx) => (
                          <Text key={idx} fontSize="xs" color={subTextCol}>
                            • {pt}
                          </Text>
                        ))}
                      </VStack>
                    </CardBody>
                  </Card>
                );
              })}
            </SimpleGrid>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
