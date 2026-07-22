import React from 'react';
import type { AttendanceStatus } from '../../types';

interface StatusToggleProps {
  value: AttendanceStatus;
  onChange: (status: AttendanceStatus) => void;
  disabled?: boolean;
  compact?: boolean;
}

const statuses: { value: AttendanceStatus; label: string; shortLabel: string }[] = [
  { value: 'P', label: 'Present', shortLabel: 'P' },
  { value: 'A', label: 'Absent', shortLabel: 'A' },
  { value: 'L', label: 'Late', shortLabel: 'L' },
  { value: 'HD', label: 'Half Day', shortLabel: 'HD' },
  { value: 'E', label: 'Excused', shortLabel: 'E' },
];

export function StatusToggle({
  value,
  onChange,
  disabled = false,
  compact = false,
}: StatusToggleProps) {
  return (
    <div className={`status-toggle ${compact ? 'status-toggle--compact' : ''}`}>
      {statuses.map((status) => (
        <button
          key={status.value}
          type="button"
          className={`status-toggle__btn status-toggle__btn--${status.value.toLowerCase()} ${
            value === status.value ? 'status-toggle__btn--active' : ''
          }`}
          onClick={() => onChange(status.value)}
          disabled={disabled}
          title={status.label}
        >
          {compact ? status.shortLabel : status.label}
        </button>
      ))}
    </div>
  );
}
