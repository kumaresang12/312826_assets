import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_today_attendance } from '../api-client';
import type { DashboardStats, TodayAttendance } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<TodayAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, t] = await Promise.all([get_dashboard_stats(), get_today_attendance()]);
      setStats(s);
      setTodayAttendance(t);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">{error}</div><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!stats || !todayAttendance) return null;
  const statusPillClass = (status: string) => {
    const map: Record<string, string> = { Prospective: 'pill-gray', Enrolled: 'pill-blue', Active: 'pill-green', Inactive: 'pill-yellow', Graduated: 'pill-purple', Transferred: 'pill-orange' };
    return map[status] || 'pill-gray';
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's what's happening today.</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-card-icon blue">👨‍🎓</div>
          <div className="stat-card-value">{stats.total_students}</div>
          <div className="stat-card-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?enrollment_status=Active')}>
          <div className="stat-card-icon green">✓</div>
          <div className="stat-card-value">{stats.active_students}</div>
          <div className="stat-card-label">Active Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-card-icon purple">🏫</div>
          <div className="stat-card-value">{stats.total_classes}</div>
          <div className="stat-card-label">Total Classes</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon orange">📋</div>
          <div className="stat-card-value">{todayAttendance.attendance_rate.toFixed(1)}%</div>
          <div className="stat-card-label">Today's Attendance</div>
        </div>
      </div>
      <div className="two-column">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today's Attendance Overview</h3>
            <span className="pill pill-blue">{todayAttendance.date}</span>
          </div>
          <div className="card-body">
            <div className="report-summary">
              <div className="report-stat"><div className="report-stat-value" style={{ color: 'var(--accent-success)' }}>{todayAttendance.present_count}</div><div className="report-stat-label">Present</div></div>
              <div className="report-stat"><div className="report-stat-value" style={{ color: 'var(--accent-danger)' }}>{todayAttendance.absent_count}</div><div className="report-stat-label">Absent</div></div>
              <div className="report-stat"><div className="report-stat-value" style={{ color: 'var(--accent-warning)' }}>{todayAttendance.late_count}</div><div className="report-stat-label">Late</div></div>
              <div className="report-stat"><div className="report-stat-value" style={{ color: 'var(--accent-primary)' }}>{todayAttendance.leave_count}</div><div className="report-stat-label">Leave</div></div>
            </div>
            {todayAttendance.absent_students.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <h4 className="section-title" style={{ color: 'var(--accent-danger)' }}>⚠️ Absent Students</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {todayAttendance.absent_students.slice(0, 5).map(s => (
                    <div key={s.student_id} className="list-card" onClick={() => navigate(`/students/${s.student_id}`)}>
                      <div className="list-card-info"><div className="list-card-title">{s.student_name}</div><div className="list-card-subtitle">{s.class_name}</div></div>
                      <span className="pill pill-red">Absent</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {todayAttendance.late_students.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <h4 className="section-title" style={{ color: 'var(--accent-warning)' }}>⏰ Late Students</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {todayAttendance.late_students.slice(0, 5).map(s => (
                    <div key={s.student_id} className="list-card" onClick={() => navigate(`/students/${s.student_id}`)}>
                      <div className="list-card-info"><div className="list-card-title">{s.student_name}</div><div className="list-card-subtitle">{s.class_name}</div></div>
                      <span className="pill pill-yellow">Late</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Students by Status</h3></div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {stats.students_by_status.map(s => (
                <div key={s.status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`pill ${statusPillClass(s.status)}`}>{s.status}</span>
                  <span style={{ fontWeight: 600, fontSize: 18 }}>{s.count}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 24, padding: 16, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Recent Enrollments</span>
                <span style={{ fontWeight: 600 }}>{stats.recent_enrollments}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Chronic Absentees</span>
                <span style={{ fontWeight: 600, color: 'var(--accent-danger)' }}>{stats.chronic_absentees}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}