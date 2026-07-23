import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'error' | 'gray';
  className?: string;
  style?: React.CSSProperties;
}

export function Badge({ children, variant = 'gray', className = '', style }: BadgeProps) {
  return (
    <span className={`badge badge-${variant} ${className}`} style={style}>
      {children}
    </span>
  );
}

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const statusLower = status.toLowerCase();
  
  const getVariant = (): 'success' | 'error' | 'warning' | 'primary' | 'gray' => {
    switch (statusLower) {
      case 'present':
      case 'active':
      case 'approved':
        return 'success';
      case 'absent':
      case 'inactive':
      case 'rejected':
        return 'error';
      case 'late':
      case 'half_day':
      case 'pending':
        return 'warning';
      case 'leave':
        return 'primary';
      default:
        return 'gray';
    }
  };

  const formatStatus = (s: string) => {
    return s
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return <Badge variant={getVariant()}>{formatStatus(status)}</Badge>;
}

interface AttendanceStatusBadgeProps {
  status: string;
}

export function AttendanceStatusBadge({ status }: AttendanceStatusBadgeProps) {
  const statusClass = `status-${status.toLowerCase().replace('_', '-')}`;
  
  const formatStatus = (s: string) => {
    return s
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <span className={`badge ${statusClass}`}>
      {formatStatus(status)}
    </span>
  );
}
