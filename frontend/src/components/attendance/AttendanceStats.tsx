import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface AttendanceStatsProps {
  percentage: number;
  totalDays: number;
  present: number;
  absent: number;
  late: number;
  trend?: number; // Percentage change from previous period
}

export function AttendanceStats({
  percentage,
  totalDays,
  present,
  absent,
  late,
  trend,
}: AttendanceStatsProps) {
  const getTrendIcon = () => {
    if (!trend || trend === 0) {
      return <Minus size={16} className="trend-icon trend-icon--neutral" />;
    }
    if (trend > 0) {
      return <TrendingUp size={16} className="trend-icon trend-icon--up" />;
    }
    return <TrendingDown size={16} className="trend-icon trend-icon--down" />;
  };

  const getPercentageColor = () => {
    if (percentage >= 90) return 'attendance-stats__percentage--excellent';
    if (percentage >= 75) return 'attendance-stats__percentage--good';
    if (percentage >= 60) return 'attendance-stats__percentage--average';
    return 'attendance-stats__percentage--poor';
  };

  return (
    <div className="attendance-stats">
      <div className="attendance-stats__main">
        <div className={`attendance-stats__percentage ${getPercentageColor()}`}>
          {percentage.toFixed(1)}%
        </div>
        {trend !== undefined && (
          <div className={`attendance-stats__trend ${trend >= 0 ? 'trend--positive' : 'trend--negative'}`}>
            {getTrendIcon()}
            <span>{Math.abs(trend).toFixed(1)}%</span>
          </div>
        )}
      </div>
      <div className="attendance-stats__details">
        <div className="stat-item">
          <span className="stat-item__value">{totalDays}</span>
          <span className="stat-item__label">Total Days</span>
        </div>
        <div className="stat-item stat-item--present">
          <span className="stat-item__value">{present}</span>
          <span className="stat-item__label">Present</span>
        </div>
        <div className="stat-item stat-item--absent">
          <span className="stat-item__value">{absent}</span>
          <span className="stat-item__label">Absent</span>
        </div>
        <div className="stat-item stat-item--late">
          <span className="stat-item__value">{late}</span>
          <span className="stat-item__label">Late</span>
        </div>
      </div>
    </div>
  );
}
