import React from 'react';

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'gray' | 'secondary';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}

export function Badge({ variant = 'gray', children, className = '', size = 'md' }: BadgeProps) {
  const variantClass = variant === 'secondary' ? 'badge-gray' : `badge-${variant}`;
  const sizeClass = size === 'sm' ? 'badge-sm' : '';
  return <span className={`badge ${variantClass} ${sizeClass} ${className}`.trim()}>{children}</span>;
}

type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave' | 'holiday';

interface AttendanceBadgeProps {
  status: AttendanceStatus;
  children?: React.ReactNode;
}

export function AttendanceBadge({ status, children }: AttendanceBadgeProps) {
  const statusLabels: Record<AttendanceStatus, string> = {
    present: 'Present',
    absent: 'Absent',
    late: 'Late',
    half_day: 'Half Day',
    leave: 'Leave',
    holiday: 'Holiday',
  };

  const statusClasses: Record<AttendanceStatus, string> = {
    present: 'status-present',
    absent: 'status-absent',
    late: 'status-late',
    half_day: 'status-half-day',
    leave: 'status-leave',
    holiday: 'status-holiday',
  };

  return (
    <span className={`badge ${statusClasses[status] || 'badge-gray'}`}>
      {children || statusLabels[status] || status}
    </span>
  );
}

interface StatusBadgeProps {
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  children?: React.ReactNode;
}

export function StatusBadge({ status, children }: StatusBadgeProps) {
  const statusLabels: Record<string, string> = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  };

  const statusClasses: Record<string, string> = {
    pending: 'badge-warning',
    approved: 'badge-success',
    rejected: 'badge-danger',
    cancelled: 'badge-gray',
  };

  return (
    <span className={`badge ${statusClasses[status] || 'badge-gray'}`}>
      {children || statusLabels[status] || status}
    </span>
  );
}
