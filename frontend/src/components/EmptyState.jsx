import { Box, Button, Flex, Heading, Text, useColorModeValue } from '@chakra-ui/react';

export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  const bg = useColorModeValue('#FFFFFF', '#0D2137');
  const borderCol = useColorModeValue('#E2E8F0', 'whiteAlpha.200');
  const iconBg = useColorModeValue('#EEF4FA', 'rgba(245, 158, 11, 0.14)');
  const iconCol = useColorModeValue('#0D3B66', '#F59E0B');
  const titleCol = useColorModeValue('#0D3B66', '#F7FAFC');
  const descCol = useColorModeValue('gray.600', 'gray.400');

  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      textAlign="center"
      py={10}
      px={6}
      bg={bg}
      borderRadius="xl"
      borderWidth="1px"
      borderColor={borderCol}
      borderStyle="dashed"
    >
      {Icon && (
        <Box p={3} borderRadius="full" bg={iconBg} color={iconCol} mb={3}>
          <Icon size={24} />
        </Box>
      )}
      <Heading size="sm" color={titleCol} mb={1}>
        {title}
      </Heading>
      <Text fontSize="sm" color={descCol} maxW="md" mb={actionLabel ? 4 : 0}>
        {description}
      </Text>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Flex>
  );
}
