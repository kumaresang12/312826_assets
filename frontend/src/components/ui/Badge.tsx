import { ReactNode } from 'react';

interface BadgeProps {
  variant?: 'primary' | 'success' | 'warning' | 'error' | 'gray';
  children: ReactNode;
}

export function Badge({ variant = 'gray', children }: BadgeProps) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const statusMap: Record<string, { className: string; label: string }> = {
    PRESENT: { className: 'present', label: 'Present' },
    ABSENT: { className: 'absent', label: 'Absent' },
    LATE: { className: 'late', label: 'Late' },
    HALF_DAY: { className: 'halfday', label: 'Half Day' },
    LEAVE: { className: 'leave', label: 'Leave' },
    HOLIDAY: { className: 'holiday', label: 'Holiday' },
    PENDING: { className: 'late', label: 'Pending' },
    APPROVED: { className: 'present', label: 'Approved' },
    REJECTED: { className: 'absent', label: 'Rejected' },
    CANCELLED: { className: 'holiday', label: 'Cancelled' },
    ACTIVE: { className: 'present', label: 'Active' },
    INACTIVE: { className: 'absent', label: 'Inactive' },
    ARCHIVED: { className: 'holiday', label: 'Archived' },
    TRANSFERRED: { className: 'leave', label: 'Transferred' },
  };

  const config = statusMap[status] || { className: 'holiday', label: status };

  return <span className={`status-badge ${config.className}`}>{config.label}</span>;
}
