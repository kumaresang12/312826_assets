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
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tickets?status=new')}>
          <div className="stat-value">{stats.total_open_tickets}</div>
          <div className="stat-label">Open Tickets</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets')}>
          <div className="stat-value">{stats.sla_at_risk_count}</div>
          <div className="stat-label">SLA At Risk</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.tickets_created_today}</div>
          <div className="stat-label">Created Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.tickets_resolved_today}</div>
          <div className="stat-label">Resolved Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avg_response_time_hours?.toFixed(1) ?? '-'}h</div>
          <div className="stat-label">Avg Response Time</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avg_resolution_time_hours?.toFixed(1) ?? '-'}h</div>
          <div className="stat-label">Avg Resolution Time</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Tickets by Status</div>
        <div className="card-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {Object.entries(stats.tickets_by_status || {}).map(([status, count]) => (
              <div key={status} style={{ padding: '8px 16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <span className={`pill pill-${status}`}>{status.replace('_', ' ')}</span>
                <span style={{ marginLeft: '8px', fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '16px' }}>
        <div className="card-header">Tickets by Priority</div>
        <div className="card-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {Object.entries(stats.tickets_by_priority || {}).map(([priority, count]) => (
              <div key={priority} style={{ padding: '8px 16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <span className={`pill pill-${priority}`}>{priority.toUpperCase()}</span>
                <span style={{ marginLeft: '8px', fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}