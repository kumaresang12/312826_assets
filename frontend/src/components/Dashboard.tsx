import { useEffect, useState } from 'react';
import {
  Users,
  BookOpen,
  UserCheck,
  AlertTriangle,
  TrendingUp,
  Calendar,
} from 'lucide-react';
import { getDashboardMetrics, getStudentsBelowThreshold, getDailyReport } from '../api-client';
import type { DashboardMetrics, StudentBelowThreshold, DailyAttendanceReport } from '../types';

export default function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [lowAttendance, setLowAttendance] = useState<StudentBelowThreshold[]>([]);
  const [dailyReports, setDailyReports] = useState<DailyAttendanceReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [metricsData, lowAttendanceData, reportsData] = await Promise.all([
          getDashboardMetrics(),
          getStudentsBelowThreshold(85),
          getDailyReport(),
        ]);
        setMetrics(metricsData);
        setLowAttendance(lowAttendanceData);
        setDailyReports(reportsData);
      } catch (err) {
        setError('Failed to load dashboard data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-skeleton" style={{ height: '200px', marginBottom: '24px' }} />
        <div className="loading-skeleton" style={{ height: '300px' }} />
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="page-content">
        <div className="alert alert-error">
          <AlertTriangle className="alert-icon" />
          <div className="alert-content">
            <div className="alert-title">Error</div>
            <div className="alert-description">{error || 'Failed to load data'}</div>
          </div>
        </div>
      </div>
    );
  }

  const getAttendanceColor = (rate: number) => {
    if (rate >= 90) return 'success';
    if (rate >= 75) return 'warning';
    return 'error';
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of attendance metrics and statistics</p>
      </div>

      <div className="page-content">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon primary">
              <Users size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Total Students</div>
              <div className="stat-value">{metrics.total_students}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon info">
              <BookOpen size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Active Classes</div>
              <div className="stat-value">{metrics.total_classes}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon success">
              <UserCheck size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Today's Attendance</div>
              <div className="stat-value">{metrics.todays_attendance_rate.toFixed(1)}%</div>
              <div className={`stat-change ${getAttendanceColor(metrics.todays_attendance_rate)}`}>
                <TrendingUp size={14} />
                <span>Weekly avg: {metrics.weekly_attendance_rate.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon warning">
              <AlertTriangle size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Below Threshold</div>
              <div className="stat-value">{metrics.students_below_threshold}</div>
              <div className="stat-change">
                <span>Students below 85% attendance</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-6)' }}>
          {/* Today's Classes */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Today's Class Reports</h3>
              <Calendar size={20} style={{ color: 'var(--text-tertiary)' }} />
            </div>
            <div className="card-body">
              {dailyReports.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                  <p className="text-secondary">No attendance data for today</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReports.map((report) => (
                        <tr key={report.class_id}>
                          <td>{report.class_name}</td>
                          <td>
                            <span className="badge badge-present">{report.present}</span>
                          </td>
                          <td>
                            <span className="badge badge-absent">{report.absent}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                              <div className="progress-bar" style={{ width: '60px' }}>
                                <div
                                  className={`progress-fill ${getAttendanceColor(report.attendance_rate)}`}
                                  style={{ width: `${report.attendance_rate}%` }}
                                />
                              </div>
                              <span className="text-sm">{report.attendance_rate.toFixed(0)}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Students Below Threshold */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Students Needing Attention</h3>
              <AlertTriangle size={20} style={{ color: 'var(--color-warning-500)' }} />
            </div>
            <div className="card-body">
              {lowAttendance.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                  <p className="text-secondary">All students above 85% attendance</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>ID</th>
                        <th>Attendance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowAttendance.slice(0, 5).map((item) => (
                        <tr key={item.student.id}>
                          <td>
                            {item.student.first_name} {item.student.last_name}
                          </td>
                          <td className="text-secondary">{item.student.student_id}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                              <div className="progress-bar" style={{ width: '60px' }}>
                                <div
                                  className={`progress-fill ${getAttendanceColor(item.attendance_rate)}`}
                                  style={{ width: `${item.attendance_rate}%` }}
                                />
                              </div>
                              <span className="text-sm" style={{ color: 'var(--color-error-500)' }}>
                                {item.attendance_rate.toFixed(0)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
