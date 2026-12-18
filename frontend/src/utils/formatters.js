export function formatDate(dateVal) {
  if (!dateVal) return '—';
  return new Date(dateVal).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function toInputDate(dateVal) {
  if (!dateVal) return new Date().toISOString().slice(0, 10);
  return new Date(dateVal).toISOString().slice(0, 10);
}

export function formatLabel(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export const STATUS_COLORS = {
  COMPLETED: 'green',
  APPROVED: 'green',
  IN_PROGRESS: 'blue',
  UNDER_REVIEW: 'purple',
  SUBMITTED: 'cyan',
  PENDING: 'orange',
  NOT_STARTED: 'gray',
  NOT_SUBMITTED: 'gray',
  ON_HOLD: 'yellow',
  CHANGES_REQUESTED: 'red',
  LOW: 'gray',
  MEDIUM: 'blue',
  HIGH: 'orange',
  CRITICAL: 'red'
};
