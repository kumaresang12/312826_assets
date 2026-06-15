import { useState, useEffect } from 'react';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger-500)' }}>{error}</div></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of student records and system metrics</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon">👨‍🎓</div>
          </div>
          <div className="stat-value">{stats.total_students.toLocaleString()}</div>
          <div className="stat-label">Total Students</div>
          <div className="stat-trend up">↑ {stats.active_students} active</div>
        </div>
        <div className="stat-card success">
          <div className="stat-header">
            <div className="stat-icon">📝</div>
          </div>
          <div className="stat-value">{stats.total_enrollments.toLocaleString()}</div>
          <div className="stat-label">Total Enrollments</div>
          <div className="stat-trend up">↑ {stats.active_enrollments} active</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-header">
            <div className="stat-icon">📖</div>
          </div>
          <div className="stat-value">{stats.total_courses}</div>
          <div className="stat-label">Total Courses</div>
          <div className="stat-trend">{stats.active_sections} active sections</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-header">
            <div className="stat-icon">✍️</div>
          </div>
          <div className="stat-value">{stats.total_registrations.toLocaleString()}</div>
          <div className="stat-label">Course Registrations</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-header">
            <div className="stat-icon">✅</div>
          </div>
          <div className="stat-value">{stats.attendance_rate.toFixed(1)}%</div>
          <div className="stat-label">Attendance Rate</div>
        </div>
        <div className="stat-card teal">
          <div className="stat-header">
            <div className="stat-icon">⚠️</div>
          </div>
          <div className="stat-value">{stats.students_with_holds}</div>
          <div className="stat-label">Students with Holds</div>
          <div className="stat-trend">{stats.pending_enrollments} pending enrollments</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Enrollment by Status</h3>
          </div>
          <div className="card-body">
            {stats.enrollment_by_status.map(item => (
              <div key={item.status} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
                <span className={`status-badge status-${item.status}`}>{item.status}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance by Day</h3>
          </div>
          <div className="card-body">
            {stats.attendance_by_day.map(item => (
              <div key={item.day} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
                <span style={{ textTransform: 'capitalize' }}>{item.day}</span>
                <span>
                  <span style={{ color: 'var(--success-500)' }}>{item.present} ✓</span>
                  {' / '}
                  <span style={{ color: 'var(--danger-500)' }}>{item.absent} ✗</span>
                  {' '}
                  <strong>({item.rate.toFixed(1)}%)</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}