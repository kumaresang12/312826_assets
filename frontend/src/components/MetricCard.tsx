import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  iconBgColor?: string;
  iconColor?: string;
  change?: {
    value: string;
    positive: boolean;
  };
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  iconBgColor = 'var(--color-primary-100)',
  iconColor = 'var(--color-primary-600)',
  change,
}: MetricCardProps) {
  return (
    <div className="metric-card">
      <div
        className="metric-card-icon"
        style={{ backgroundColor: iconBgColor }}
      >
        <Icon size={20} color={iconColor} />
      </div>
      <div className="metric-card-value">{value}</div>
      <div className="metric-card-label">{label}</div>
      {change && (
        <div className={`metric-card-change ${change.positive ? 'positive' : 'negative'}`}>
          {change.positive ? '+' : ''}{change.value}
        </div>
      )}
    </div>
  );
}
