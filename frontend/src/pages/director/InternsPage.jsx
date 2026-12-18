import { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  Stack,
  Text
} from '@chakra-ui/react';
import { Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function InternsPage() {
  const navigate = useNavigate();
  const [interns, setInterns] = useState([]);

  useEffect(() => {
    api
      .get('/dashboard/director')
      .then((res) => setInterns(res.internPerformance || []))
      .catch(() => {});
  }, []);

  return (
    <Stack spacing={5}>
      <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
        <Box>
          <Heading size="md" color="navy.700">Interns</Heading>
          <Text fontSize="sm" color="gray.600">Select an intern to view their complete activity timeline, projects, and reports.</Text>
        </Box>
        <Button size="sm" onClick={() => navigate('/director/admin')}>
          Add / Manage Interns
        </Button>
      </Flex>

      {interns.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No interns found"
          description="Create an intern account in Administration to begin monitoring."
          actionLabel="Go to Administration"
          onAction={() => navigate('/director/admin')}
        />
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
          {interns.map((intern) => (
            <Card
              key={intern.id}
              cursor="pointer"
              _hover={{ shadow: 'md', borderColor: 'navy.300' }}
              onClick={() => navigate(`/director/interns/${intern.id}`)}
            >
              <CardBody>
                <HStack spacing={3} mb={3}>
                  <Avatar name={intern.name} bg="navy.700" color="white" size="md" />
                  <Box minW={0}>
                    <Heading size="sm" color="navy.700" noOfLines={1}>{intern.name}</Heading>
                    <Text fontSize="xs" color="gray.500" noOfLines={1}>{intern.designation}</Text>
                    <Text fontSize="xs" color="gray.400" noOfLines={1}>{intern.email}</Text>
                  </Box>
                </HStack>

                <SimpleGrid columns={3} gap={2} textAlign="center" bg="gray.50" p={2.5} borderRadius="lg">
                  <Box>
                    <Text fontSize="md" fontWeight="700" color="navy.700">{intern.totalActivities}</Text>
                    <Text fontSize="10px" color="gray.500">Activities</Text>
                  </Box>
                  <Box>
                    <Text fontSize="md" fontWeight="700" color="blue.600">{intern.projectsCount}</Text>
                    <Text fontSize="10px" color="gray.500">Projects</Text>
                  </Box>
                  <Box>
                    <Text fontSize="md" fontWeight="700" color="purple.600">{intern.deliverablesCount}</Text>
                    <Text fontSize="10px" color="gray.500">Deliverables</Text>
                  </Box>
                </SimpleGrid>

                <Text fontSize="11px" color="gray.400" mt={3}>
                  Last updated: {formatDate(intern.lastUpdated)}
                </Text>
              </CardBody>
            </Card>
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}
