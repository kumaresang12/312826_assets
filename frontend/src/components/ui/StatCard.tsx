import { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'error';
  change?: {
    value: string;
    positive: boolean;
  };
}

export function StatCard({ label, value, icon, variant = 'primary', change }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${variant}`}>{icon}</div>
      <div className="stat-content">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {change && (
          <div className={`stat-change ${change.positive ? 'positive' : 'negative'}`}>
            {change.positive ? '↑' : '↓'} {change.value}
          </div>
        )}
      </div>
    </div>
  );
}
