import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  subtitle?: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger';
  trend?: { value: number; isPositive: boolean };
  change?: { value: number; label: string };
}

export function StatsCard({ title, value, icon, subtitle, variant = 'primary', trend, change }: StatsCardProps) {
  return (
    <div className={`stats-card ${variant}`}>
      {icon && <div className={`stats-icon ${variant}`}>{icon}</div>}
      <div className="stats-content">
        <h3 className="stats-title">{title}</h3>
        <div className="stats-value">{value}</div>
        {subtitle && <div className="stats-subtitle">{subtitle}</div>}
        {trend && (
          <div className={`stats-trend ${trend.isPositive ? 'positive' : 'negative'}`}>
            <span>{trend.isPositive ? '+' : ''}{trend.value}%</span>
          </div>
        )}
        {change && (
          <div className={`stats-change ${change.value >= 0 ? 'positive' : 'negative'}`}>
            <span>{change.value >= 0 ? '+' : ''}{change.value}%</span>
            <span>{change.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}
