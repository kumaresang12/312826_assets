import { useState, useEffect } from 'react';
import { TrendingUp, Calendar, FileText, Star } from 'lucide-react';
import { api } from '../../api-client';
import type { StudentDashboard as StudentDashboardData } from '../../types';
import StatCard from '../common/StatCard';
import LoadingSpinner from '../common/LoadingSpinner';
import Badge, { getStatusBadgeVariant } from '../common/Badge';

export default function StudentDashboard() {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.getStudentDashboard();
      setData(response);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="empty-state">
        <p>Failed to load dashboard data</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Dashboard</h1>
          <p className="page-subtitle">View your attendance and academic progress</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Overall Attendance"
          value={`${data.overall_attendance_percentage?.toFixed(1) || 0}%`}
          icon={<TrendingUp size={24} />}
          variant={data.overall_attendance_percentage >= 75 ? 'success' : data.overall_attendance_percentage >= 50 ? 'warning' : 'danger'}
        />
        <StatCard
          title="Today's Status"
          value={data.today_status ? data.today_status.replace('_', ' ') : 'Not Marked'}
          icon={<Calendar size={24} />}
          variant={data.today_status === 'present' ? 'success' : data.today_status === 'absent' ? 'danger' : 'info'}
        />
        <StatCard
          title="Pending Leaves"
          value={data.pending_leave_requests}
          icon={<FileText size={24} />}
          variant="warning"
        />
        <StatCard
          title="Upcoming Holidays"
          value={data.upcoming_holidays?.length || 0}
          icon={<Star size={24} />}
          variant="info"
        />
      </div>

      <div className="grid grid-cols-2 gap-6 mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Calendar size={20} /> Monthly Breakdown
            </h3>
          </div>
          <div className="card-body">
            {data.monthly_breakdown && data.monthly_breakdown.length > 0 ? (
              <div className="monthly-list">
                {data.monthly_breakdown.slice(0, 6).map((month, index) => (
                  <div key={index} className="monthly-item">
                    <div className="monthly-info">
                      <span className="month-name">{month.month}</span>
                      <span className="month-percentage">
                        {month.attendance_percentage?.toFixed(0) || 0}%
                      </span>
                    </div>
                    <div className="progress">
                      <div
                        className={`progress-bar ${
                          (month.attendance_percentage || 0) >= 75
                            ? 'success'
                            : (month.attendance_percentage || 0) >= 50
                            ? 'warning'
                            : 'danger'
                        }`}
                        style={{ width: `${month.attendance_percentage || 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No data available</p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Subject-wise Attendance</h3>
          </div>
          <div className="card-body">
            {data.subject_wise_attendance && data.subject_wise_attendance.length > 0 ? (
              <div className="subject-list">
                {data.subject_wise_attendance.map((subject, index) => (
                  <div key={index} className="subject-item">
                    <div className="subject-info">
                      <span className="subject-name">{subject.subject_name}</span>
                      <span className="subject-stats text-sm text-muted">
                        {subject.attended}/{subject.total_classes} classes
                      </span>
                    </div>
                    <div className="subject-percentage">
                      <span
                        className={
                          (subject.attendance_percentage || 0) >= 75
                            ? 'text-success'
                            : (subject.attendance_percentage || 0) >= 50
                            ? 'text-warning'
                            : 'text-danger'
                        }
                      >
                        {subject.attendance_percentage?.toFixed(0) || 0}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No data available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card mt-6">
        <div className="card-header">
          <h3 className="card-title">
            <Star size={20} /> Upcoming Holidays
          </h3>
        </div>
        <div className="card-body">
          {data.upcoming_holidays && data.upcoming_holidays.length > 0 ? (
            <div className="holiday-list">
              {data.upcoming_holidays.slice(0, 5).map((holiday, index) => (
                <div key={index} className="holiday-item">
                  <div className="flex items-center gap-4">
                    <div className="holiday-date">
                      <span className="text-lg font-bold">
                        {new Date(holiday.start_date).getDate()}
                      </span>
                      <span className="text-xs text-muted">
                        {new Date(holiday.start_date).toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                    </div>
                    <div>
                      <div className="font-medium">{holiday.name}</div>
                      <Badge variant={getStatusBadgeVariant(holiday.holiday_type)}>
                        {holiday.holiday_type}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No upcoming holidays</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
