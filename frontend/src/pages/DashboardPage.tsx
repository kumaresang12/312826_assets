import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_attendance_summary, get_recent_activity } from '../api-client';
import type { DashboardStats, ClassAttendanceSummary, ActivityLog } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [attendance, setAttendance] = useState<ClassAttendanceSummary[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().split('T')[0];
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, attendanceData, activityData] = await Promise.all([
        get_dashboard_stats(),
        get_attendance_summary(),
        get_recent_activity(10)
      ]);
      setStats(statsData);
      setAttendance(attendanceData);
      setActivity(activityData);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const handleActivityClick = (log: ActivityLog) => {
    const type = log.entity_type.toLowerCase();
    if (type.includes('student')) navigate(`/students/${log.entity_id}`);
    else if (type.includes('class')) navigate(`/classes/${log.entity_id}`);
    else if (type.includes('enrollment')) navigate('/students');
    else if (type.includes('attendance')) navigate('/attendance');
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>{error}</div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-header">
            <div className="stat-icon blue">👥</div>
          </div>
          <div className="stat-value">{stats?.total_students ?? 0}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?enrollment_status=Active')}>
          <div className="stat-header">
            <div className="stat-icon green">✓</div>
          </div>
          <div className="stat-value">{stats?.active_students ?? 0}</div>
          <div className="stat-label">Active Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-header">
            <div className="stat-icon purple">📚</div>
          </div>
          <div className="stat-value">{stats?.total_classes ?? 0}</div>
          <div className="stat-label">Total Classes</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-header">
            <div className="stat-icon yellow">📊</div>
          </div>
          <div className="stat-value">{((stats?.todays_attendance_rate ?? 0) * 100).toFixed(1)}%</div>
          <div className="stat-label">Today's Attendance</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/attendance?status=Absent&date=${today}`)}>
          <div className="stat-header">
            <div className="stat-icon red">✗</div>
          </div>
          <div className="stat-value">{stats?.absent_today ?? 0}</div>
          <div className="stat-label">Absent Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/attendance?status=Late&date=${today}`)}>
          <div className="stat-header">
            <div className="stat-icon yellow">⏰</div>
          </div>
          <div className="stat-value">{stats?.late_today ?? 0}</div>
          <div className="stat-label">Late Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?enrollment_status=Prospective')}>
          <div className="stat-header">
            <div className="stat-icon blue">📋</div>
          </div>
          <div className="stat-value">{stats?.pending_enrollments ?? 0}</div>
          <div className="stat-label">Pending Enrollments</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Class Attendance Summary</h2>
          </div>
          <div className="card-body">
            {attendance.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📊</div>
                <p className="empty-text">No attendance data for today</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table table-clickable">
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
                    {attendance.map((item) => (
                      <tr key={item.class_id} onClick={() => navigate(`/classes/${item.class_id}`)}>
                        <td>{item.class_name}</td>
                        <td><span className="pill pill-green">{item.present_count}</span></td>
                        <td><span className="pill pill-red">{item.absent_count}</span></td>
                        <td><span className="pill pill-yellow">{item.late_count}</span></td>
                        <td>{(item.attendance_rate * 100).toFixed(0)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
          </div>
          <div className="card-body">
            {activity.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📝</div>
                <p className="empty-text">No recent activity</p>
              </div>
            ) : (
              <div className="activity-list">
                {activity.map((log) => (
                  <div key={log.id} className="activity-item" onClick={() => handleActivityClick(log)}>
                    <div className={`activity-icon ${log.action}`}>
                      {log.action === 'created' ? '+' : log.action === 'updated' ? '✎' : '×'}
                    </div>
                    <div className="activity-content">
                      <div className="activity-desc">{log.description}</div>
                      <div className="activity-meta">
                        {log.performed_by && `by ${log.performed_by} • `}
                        {new Date(log.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}