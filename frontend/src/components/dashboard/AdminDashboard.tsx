import { useState, useEffect } from 'react';
import {
  Users,
  GraduationCap,
  School,
  TrendingUp,
  AlertTriangle,
  Calendar,
  Clock,
  FileText,
} from 'lucide-react';
import { api } from '../../api-client';
import type { AdminDashboard as AdminDashboardData } from '../../types';
import StatCard from '../common/StatCard';
import LoadingSpinner from '../common/LoadingSpinner';

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.getAdminDashboard();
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

  const maxAttendance = Math.max(...(data.daily_trend?.map((d) => d.attendance_percentage) || [100]), 100);

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's your school overview.</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Total Students"
          value={data.total_students}
          icon={<GraduationCap size={24} />}
          variant="primary"
        />
        <StatCard
          title="Total Teachers"
          value={data.total_teachers}
          icon={<Users size={24} />}
          variant="info"
        />
        <StatCard
          title="Total Classes"
          value={data.total_classes}
          icon={<School size={24} />}
          variant="success"
        />
        <StatCard
          title="Today's Attendance"
          value={`${data.today_attendance_percentage?.toFixed(1) || 0}%`}
          icon={<TrendingUp size={24} />}
          variant={data.today_attendance_percentage >= 80 ? 'success' : data.today_attendance_percentage >= 60 ? 'warning' : 'danger'}
        />
      </div>

      <div className="grid grid-cols-3 gap-6 mt-6">
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <h3 className="card-title">Today's Summary</h3>
          </div>
          <div className="card-body">
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
              <div className="stat-card">
                <div className="stat-icon success">
                  <Users size={20} />
                </div>
                <div className="stat-content">
                  <div className="stat-label">Present</div>
                  <div className="stat-value">{data.present_today}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon danger">
                  <Users size={20} />
                </div>
                <div className="stat-content">
                  <div className="stat-label">Absent</div>
                  <div className="stat-value">{data.absent_today}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon warning">
                  <Clock size={20} />
                </div>
                <div className="stat-content">
                  <div className="stat-label">Late Arrivals</div>
                  <div className="stat-value">{data.late_arrivals}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon info">
                  <FileText size={20} />
                </div>
                <div className="stat-content">
                  <div className="stat-label">Pending Leaves</div>
                  <div className="stat-value">{data.pending_leave_requests}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Stats</h3>
          </div>
          <div className="card-body">
            <div className="detail-list">
              <div className="detail-item">
                <span className="detail-label">Working Days This Month</span>
                <span className="detail-value">{data.total_working_days}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Holidays This Month</span>
                <span className="detail-value">{data.holidays_this_month}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Monthly Avg Attendance</span>
                <span className="detail-value">{data.average_monthly_attendance?.toFixed(1) || 0}%</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Pending Submissions</span>
                <span className="detail-value text-warning">{data.attendance_not_submitted}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Calendar size={20} /> Weekly Attendance Trend
            </h3>
          </div>
          <div className="card-body">
            {data.daily_trend && data.daily_trend.length > 0 ? (
              <div className="chart-container">
                <div className="bar-chart">
                  {data.daily_trend.slice(-7).map((day, index) => (
                    <div key={index} className="bar-item">
                      <div className="bar-fill-container">
                        <div
                          className={`bar-fill ${
                            day.attendance_percentage >= 80
                              ? 'success'
                              : day.attendance_percentage >= 60
                              ? 'warning'
                              : 'danger'
                          }`}
                          style={{
                            height: `${(day.attendance_percentage / maxAttendance) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="bar-label">
                        {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                    </div>
                  ))}
                </div>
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
            <h3 className="card-title">
              <School size={20} /> Class-wise Attendance
            </h3>
          </div>
          <div className="card-body">
            {data.class_wise_attendance && data.class_wise_attendance.length > 0 ? (
              <div className="class-attendance-list">
                {data.class_wise_attendance.slice(0, 6).map((cls, index) => (
                  <div key={index} className="class-attendance-item">
                    <div className="class-info">
                      <span className="class-name">{cls.class_name}</span>
                      <span className="class-percentage">
                        {cls.attendance_percentage?.toFixed(0) || 0}%
                      </span>
                    </div>
                    <div className="progress">
                      <div
                        className={`progress-bar ${
                          (cls.attendance_percentage || 0) >= 80
                            ? 'success'
                            : (cls.attendance_percentage || 0) >= 60
                            ? 'warning'
                            : 'danger'
                        }`}
                        style={{ width: `${cls.attendance_percentage || 0}%` }}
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
      </div>

      <div className="card mt-6">
        <div className="card-header">
          <h3 className="card-title">
            <AlertTriangle size={20} /> Recent Activity
          </h3>
        </div>
        <div className="card-body">
          {data.recent_activity && data.recent_activity.length > 0 ? (
            <div className="activity-list">
              {data.recent_activity.slice(0, 8).map((activity, index) => (
                <div key={index} className="activity-item">
                  <div className="activity-dot" />
                  <div className="activity-content">
                    <span className="activity-message">{activity.description}</span>
                    <span className="activity-time">
                      {new Date(activity.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No recent activity</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
