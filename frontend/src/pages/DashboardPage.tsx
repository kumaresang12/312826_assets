import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_attendance_summary } from '../api-client';
import type { DashboardStats, ClassAttendanceSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [summary, setSummary] = useState<ClassAttendanceSummary[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchData = async (d: string) => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, summaryData] = await Promise.all([
        get_dashboard_stats(d),
        get_attendance_summary({ date: d })
      ]);
      setStats(statsData);
      setSummary(summaryData);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(date); }, [date]);
  const getStatusBadge = (recorded: boolean, rate: number) => {
    if (!recorded) return <span className="badge badge-gray">Not Recorded</span>;
    if (rate >= 90) return <span className="badge badge-green">{rate.toFixed(1)}%</span>;
    if (rate >= 75) return <span className="badge badge-yellow">{rate.toFixed(1)}%</span>;
    return <span className="badge badge-red">{rate.toFixed(1)}%</span>;
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p className="empty-state-text">{error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of student records and attendance</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
          <button className="btn btn-secondary" onClick={() => fetchData(date)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
            Refresh
          </button>
        </div>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/students')}>
            <div className="stat-icon">👥</div>
            <div className="stat-value">{stats.total_students}</div>
            <div className="stat-label">Total Students</div>
          </div>
          <div className="stat-card green" onClick={() => navigate('/students?enrollment_status=Active')}>
            <div className="stat-icon">✓</div>
            <div className="stat-value">{stats.active_students}</div>
            <div className="stat-label">Active Students</div>
          </div>
          <div className="stat-card purple" onClick={() => navigate('/classes')}>
            <div className="stat-icon">📚</div>
            <div className="stat-value">{stats.total_classes}</div>
            <div className="stat-label">Total Classes</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-icon">📊</div>
            <div className="stat-value">{stats.today_attendance_rate.toFixed(1)}%</div>
            <div className="stat-label">Today's Attendance Rate</div>
          </div>
          <div className="stat-card green">
            <div className="stat-icon">✓</div>
            <div className="stat-value">{stats.today_present}</div>
            <div className="stat-label">Present Today</div>
          </div>
          <div className="stat-card red" onClick={() => navigate(`/attendance?status=Absent&date=${date}`)}>
            <div className="stat-icon">✗</div>
            <div className="stat-value">{stats.today_absent}</div>
            <div className="stat-label">Absent Today</div>
          </div>
          <div className="stat-card yellow">
            <div className="stat-icon">⏰</div>
            <div className="stat-value">{stats.today_late}</div>
            <div className="stat-label">Late Today</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🚫</div>
            <div className="stat-value">{stats.classes_without_attendance}</div>
            <div className="stat-label">Classes Without Attendance</div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Class Attendance Summary</h2>
        </div>
        {summary.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">No attendance data</div>
            <p className="empty-state-text">No attendance records for this date</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Grade</th>
                  <th>Students</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Late</th>
                  <th>Leave</th>
                  <th>Rate</th>
                </tr>
              </thead>
              <tbody>
                {summary.map(s => (
                  <tr key={s.class_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/attendance?class_id=${s.class_id}&date=${date}`)}>
                    <td style={{ fontWeight: 500 }}>{s.class_name}</td>
                    <td>{s.grade_level}</td>
                    <td>{s.total_students}</td>
                    <td><span className="badge badge-green">{s.present}</span></td>
                    <td><span className="badge badge-red">{s.absent}</span></td>
                    <td><span className="badge badge-yellow">{s.late}</span></td>
                    <td><span className="badge badge-blue">{s.leave}</span></td>
                    <td>{getStatusBadge(s.attendance_recorded, s.attendance_rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}