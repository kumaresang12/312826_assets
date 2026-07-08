import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_today_attendance_status } from '../api-client';
import type { DashboardStatsResponse, TodayAttendanceStatusResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [todayStatus, setTodayStatus] = useState<TodayAttendanceStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, statusData] = await Promise.all([
        get_dashboard_stats(),
        get_today_attendance_status()
      ]);
      setStats(statsData);
      setTodayStatus(statusData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">Error loading dashboard</p>
        <p className="empty-state-text">{error}</p>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Overview</h2>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-info-light)' }}>👨‍🎓</div>
          <div className="stat-card-label">Total Students</div>
          <div className="stat-card-value">{stats?.total_students ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/teachers')}>
          <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-success-light)' }}>👩‍🏫</div>
          <div className="stat-card-label">Total Teachers</div>
          <div className="stat-card-value">{stats?.total_teachers ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-warning-light)' }}>🏫</div>
          <div className="stat-card-label">Total Classes</div>
          <div className="stat-card-value">{stats?.total_classes ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-primary-light)' }}>📈</div>
          <div className="stat-card-label">Today's Attendance Rate</div>
          <div className="stat-card-value">
            {stats?.today_attendance_rate !== null ? `${(stats?.today_attendance_rate ?? 0).toFixed(1)}%` : 'N/A'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-success-light)' }}>✅</div>
          <div className="stat-card-label">Classes Marked Today</div>
          <div className="stat-card-value">{stats?.classes_marked_today ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ backgroundColor: 'var(--color-warning-light)' }}>⏳</div>
          <div className="stat-card-label">Classes Pending Today</div>
          <div className="stat-card-value">{stats?.classes_pending_today ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Today's Attendance Status ({todayStatus?.date})</h3>
        </div>
        <div className="card-body">
          {todayStatus?.classes && todayStatus.classes.length > 0 ? (
            <div className="table-container today-status-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Class</th>
                    <th>Grade</th>
                    <th>Students</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {todayStatus.classes.map((cls) => (
                    <tr key={cls.class_id}>
                      <td>{cls.class_name}</td>
                      <td>{cls.grade_level}</td>
                      <td>{cls.student_count}</td>
                      <td>{cls.present_count}</td>
                      <td>{cls.absent_count}</td>
                      <td>
                        <div className="complete-cell">
                          {cls.is_complete ? (
                            <span className="pill pill-success">✓ Complete</span>
                          ) : (
                            <span className="pill pill-warning">⏱ Pending</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => navigate(`/attendance?class_id=${cls.class_id}`)}
                        >
                          Mark Attendance
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p className="empty-state-title">No classes found</p>
              <p className="empty-state-text">Add classes to start tracking attendance.</p>
              <button className="btn btn-primary" onClick={() => navigate('/classes')}>Add Classes</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}