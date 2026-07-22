import React from 'react';

interface BadgeProps {
  variant: 'success' | 'danger' | 'warning' | 'info' | 'neutral';
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant, children, className = '' }: BadgeProps) {
  return (
    <span className={`badge badge--${variant} ${className}`}>
      {children}
    </span>
  );
}

// Convenience wrapper for attendance status badges
interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function AttendanceStatusBadge({ status, className = '' }: StatusBadgeProps) {
  const getVariant = (): BadgeProps['variant'] => {
    switch (status) {
      case 'P':
        return 'success';
      case 'A':
        return 'danger';
      case 'L':
        return 'warning';
      case 'HD':
        return 'info';
      case 'E':
        return 'neutral';
      default:
        return 'neutral';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'P':
        return 'Present';
      case 'A':
        return 'Absent';
      case 'L':
        return 'Late';
      case 'HD':
        return 'Half Day';
      case 'E':
        return 'Excused';
      default:
        return status;
    }
  };

  return (
    <Badge variant={getVariant()} className={className}>
      {getLabel()}
    </Badge>
  );
}

export function LeaveStatusBadge({ status, className = '' }: StatusBadgeProps) {
  const getVariant = (): BadgeProps['variant'] => {
    switch (status) {
      case 'approved':
        return 'success';
      case 'rejected':
        return 'danger';
      case 'pending':
        return 'warning';
      default:
        return 'neutral';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      case 'pending':
        return 'Pending';
      default:
        return status;
    }
  };

  return (
    <Badge variant={getVariant()} className={className}>
      {getLabel()}
    </Badge>
  );
}
