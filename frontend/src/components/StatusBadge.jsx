import { Badge } from '@chakra-ui/react';
import { STATUS_COLORS, formatLabel } from '../utils/formatters';

export default function StatusBadge({ status }) {
  const colorScheme = STATUS_COLORS[status] || 'gray';
  return (
    <Badge
      colorScheme={colorScheme}
      variant="subtle"
      px={2.5}
      py={0.5}
      borderRadius="full"
      fontSize="xs"
      fontWeight="600"
      textTransform="capitalize"
    >
      {formatLabel(status)}
    </Badge>
  );
}
