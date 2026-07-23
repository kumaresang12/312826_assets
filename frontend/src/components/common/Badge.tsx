import type { ReactNode } from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'gray';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

export default function Badge({
  children,
  variant = 'default',
  size = 'md',
}: BadgeProps) {
  const variantClass = {
    default: 'badge-default',
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
    info: 'badge-info',
    purple: 'badge-purple',
    gray: 'badge-gray',
  }[variant];

  const sizeClass = size === 'sm' ? 'badge-sm' : '';

  return <span className={`badge ${variantClass} ${sizeClass}`}>{children}</span>;
}

export type { BadgeVariant };

export function getStatusBadgeVariant(status: string): BadgeVariant {
  switch (status.toLowerCase()) {
    case 'present':
    case 'active':
    case 'approved':
      return 'success';
    case 'absent':
    case 'inactive':
    case 'rejected':
      return 'danger';
    case 'late':
    case 'pending':
      return 'warning';
    case 'leave':
    case 'holiday':
      return 'info';
    case 'half_day':
      return 'purple';
    default:
      return 'default';
  }
}
