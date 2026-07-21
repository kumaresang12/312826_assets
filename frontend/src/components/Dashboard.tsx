import { useState, useEffect } from 'react';
import {
  Users,
  BookOpen,
  UserCheck,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Calendar,
} from 'lucide-react';
import { DashboardStats, DailyReport, Class } from '../types';
import { getDashboardStats, getDailyReport, getClasses } from '../api-client';

function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [recentClasses, setRecentClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [statsData, reportData, classesData] = await Promise.all([
          getDashboardStats(),
          getDailyReport(),
          getClasses({ is_active: true, page_size: 5 }),
        ]);
        setStats(statsData);
        setDailyReport(reportData);
        setRecentClasses(classesData.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of attendance tracking</p>
        </div>
        <div className="page-content">
          <div className="loading-container">
            <div className="loading-spinner" />
            <p className="loading-text">Loading dashboard...</p>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of attendance tracking</p>
        </div>
        <div className="page-content">
          <div className="alert error">{error}</div>
        </div>
      </>
    );
  }

  const getAttendanceRateColor = (rate: number) => {
    if (rate >= 90) return 'success';
    if (rate >= 75) return 'warning';
    return 'error';
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of attendance tracking for today</p>
      </div>
      <div className="page-content">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon primary">
                <Users size={24} />
              </div>
            </div>
            <div className="stat-card-value">{stats?.total_students || 0}</div>
            <div className="stat-card-label">Total Students</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon primary">
                <BookOpen size={24} />
              </div>
            </div>
            <div className="stat-card-value">{stats?.total_classes || 0}</div>
            <div className="stat-card-label">Active Classes</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon success">
                <UserCheck size={24} />
              </div>
            </div>
            <div className="stat-card-value">{stats?.today_attendance_rate || 0}%</div>
            <div className="stat-card-label">Today's Attendance</div>
            <div className={`stat-card-change ${stats && stats.today_attendance_rate >= stats.week_attendance_rate ? 'positive' : 'negative'}`}>
              {stats && stats.today_attendance_rate >= stats.week_attendance_rate ? (
                <TrendingUp size={14} />
              ) : (
                <TrendingDown size={14} />
              )}
              <span>vs {stats?.week_attendance_rate || 0}% weekly avg</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon warning">
                <AlertTriangle size={24} />
              </div>
            </div>
            <div className="stat-card-value">{stats?.students_below_threshold || 0}</div>
            <div className="stat-card-label">Below {stats?.threshold_percentage || 85}% Threshold</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--spacing-6)' }}>
          {/* Today's Report */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Today's Attendance Report</h2>
              <div className="flex items-center gap-2">
                <Calendar size={16} />
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)' }}>
                  {dailyReport?.date || new Date().toISOString().split('T')[0]}
                </span>
              </div>
            </div>
            <div className="card-body">
              <div className="report-summary">
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-success-600)' }}>
                    {dailyReport?.present || 0}
                  </div>
                  <div className="report-summary-label">Present</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-error-600)' }}>
                    {dailyReport?.absent || 0}
                  </div>
                  <div className="report-summary-label">Absent</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-warning-600)' }}>
                    {dailyReport?.late || 0}
                  </div>
                  <div className="report-summary-label">Late</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-info-600)' }}>
                    {dailyReport?.excused || 0}
                  </div>
                  <div className="report-summary-label">Excused</div>
                </div>
              </div>

              {/* Class Breakdown */}
              {dailyReport?.class_breakdown && dailyReport.class_breakdown.length > 0 && (
                <div className="table-container" style={{ marginTop: 'var(--spacing-4)' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Late</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReport.class_breakdown.map((item) => {
                        const rate = item.total > 0 
                          ? Math.round(((item.present + item.late) / item.total) * 100) 
                          : 0;
                        return (
                          <tr key={item.class_id}>
                            <td>{item.class_name}</td>
                            <td>
                              <span className="badge present">{item.present}</span>
                            </td>
                            <td>
                              <span className="badge absent">{item.absent}</span>
                            </td>
                            <td>
                              <span className="badge late">{item.late}</span>
                            </td>
                            <td>
                              <div className="flex items-center gap-2">
                                <div className="progress-bar" style={{ width: '60px' }}>
                                  <div 
                                    className={`progress-bar-fill ${getAttendanceRateColor(rate)}`}
                                    style={{ width: `${rate}%` }}
                                  />
                                </div>
                                <span style={{ fontSize: 'var(--font-size-sm)' }}>{rate}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {(!dailyReport?.class_breakdown || dailyReport.class_breakdown.length === 0) && (
                <div className="empty-state">
                  <Calendar className="empty-state-icon" />
                  <h3 className="empty-state-title">No attendance recorded today</h3>
                  <p className="empty-state-text">Start marking attendance for your classes</p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Attendance Trends</h2>
            </div>
            <div className="card-body">
              <div style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="flex justify-between mb-4">
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
                    Today
                  </span>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)' }}>
                    {stats?.today_attendance_rate || 0}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-bar-fill ${getAttendanceRateColor(stats?.today_attendance_rate || 0)}`}
                    style={{ width: `${stats?.today_attendance_rate || 0}%` }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="flex justify-between mb-4">
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
                    This Week
                  </span>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)' }}>
                    {stats?.week_attendance_rate || 0}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-bar-fill ${getAttendanceRateColor(stats?.week_attendance_rate || 0)}`}
                    style={{ width: `${stats?.week_attendance_rate || 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-4">
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
                    This Month
                  </span>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)' }}>
                    {stats?.month_attendance_rate || 0}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div 
                    className={`progress-bar-fill ${getAttendanceRateColor(stats?.month_attendance_rate || 0)}`}
                    style={{ width: `${stats?.month_attendance_rate || 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Classes */}
        <div className="card" style={{ marginTop: 'var(--spacing-6)' }}>
          <div className="card-header">
            <h2 className="card-title">Active Classes</h2>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Class Code</th>
                    <th>Name</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Room</th>
                    <th>Enrolled</th>
                  </tr>
                </thead>
                <tbody>
                  {recentClasses.map((cls) => (
                    <tr key={cls.id}>
                      <td>
                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {cls.class_code}
                        </span>
                      </td>
                      <td>{cls.name}</td>
                      <td>{cls.subject || '-'}</td>
                      <td>{cls.teacher_name || '-'}</td>
                      <td>{cls.room || '-'}</td>
                      <td>{cls.enrolled_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
