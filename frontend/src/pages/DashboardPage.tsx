import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/bookings?status=pending')}>
          <div className="stat-label">📅 Total Bookings</div>
          <div className="stat-value">{stats.total_bookings}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/trips?status=in_transit')}>
          <div className="stat-label">🚗 Active Trips</div>
          <div className="stat-value">{stats.active_trips}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/trips?status=completed')}>
          <div className="stat-label">✅ Completed Trips</div>
          <div className="stat-value">{stats.completed_trips}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/drivers?status=available')}>
          <div className="stat-label">👤 Available Drivers</div>
          <div className="stat-value">{stats.available_drivers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/drivers?status=busy')}>
          <div className="stat-label">🚙 Busy Drivers</div>
          <div className="stat-value">{stats.busy_drivers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">⏱️ Avg Dispatch Time</div>
          <div className="stat-value">{Math.round(stats.avg_dispatch_time_seconds)}s</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/ratings')}>
          <div className="stat-label">⭐ Avg Rating</div>
          <div className="stat-value">{stats.avg_rating?.toFixed(1) || 'N/A'}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Bookings by Status</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          {Object.entries(stats.bookings_by_status || {}).map(([status, count]) => (
            <div key={status} style={{ padding: '0.5rem 1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
              <span className={`pill pill-${status}`}>{status}</span>
              <span style={{ marginLeft: '0.5rem', fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Trips by Status</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          {Object.entries(stats.trips_by_status || {}).map(([status, count]) => (
            <div key={status} style={{ padding: '0.5rem 1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
              <span className={`pill pill-${status}`}>{status}</span>
              <span style={{ marginLeft: '0.5rem', fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}