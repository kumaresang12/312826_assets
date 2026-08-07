import type { TaskStatus } from '../types';

interface StatusBadgeProps {
  status: TaskStatus;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'Review':
        return 'review';
      case 'Completed':
        return 'completed';
      case 'Input Required':
        return 'input-required';
      case 'Approval':
        return 'approval';
      default:
        return '';
    }
  };

  return <span className={`status-badge ${getStatusClass(status)}`}>{status}</span>;
}
