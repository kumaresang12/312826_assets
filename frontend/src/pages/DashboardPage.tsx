import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-label">Total Classes</div>
          <div className="stat-value">{stats.total_classes}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-label">Attendance Today</div>
          <div className="stat-value">{stats.attendance_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance?status=draft')}>
          <div className="stat-label">Pending Today</div>
          <div className="stat-value">{stats.pending_attendance_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Attendance Rate</div>
          <div className="stat-value">{stats.average_attendance_rate.toFixed(1)}%</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: 600 }}>Recent Attendance</h2>
        {stats.recent_attendance.length === 0 ? (
          <div className="empty-state">No recent attendance records.</div>
        ) : (
          <div className="recent-list">
            {stats.recent_attendance.map((item, idx) => (
              <div key={idx} className="recent-item" onClick={() => navigate(`/attendance/mark/${item.class_id}?date=${item.date}`)}>
                <div className="recent-info">
                  <span className="recent-class">{item.class_name}</span>
                  <span className="recent-date">{item.date}</span>
                </div>
                <div className="recent-stats">
                  <span style={{ color: 'var(--success)' }}>✓ {item.present_count}</span>
                  <span style={{ color: 'var(--danger)' }}>✗ {item.absent_count}</span>
                  <span className={`badge ${item.status === 'submitted' ? 'badge-success' : 'badge-warning'}`}>
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}