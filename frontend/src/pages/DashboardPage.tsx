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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/tickets')}>
          <div className="stat-value">{stats.total_tickets}</div>
          <div className="stat-label">Total Tickets</div>
        </div>
        <div className="card stat-card primary" onClick={() => navigate('/tickets?status=NEW')}>
          <div className="stat-value">{stats.open_tickets}</div>
          <div className="stat-label">Open Tickets</div>
        </div>
        <div className="card stat-card warning" onClick={() => navigate('/supervisor?review_status=PENDING')}>
          <div className="stat-value">{stats.pending_review}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tickets?status=IN_PROGRESS')}>
          <div className="stat-value">{stats.in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card success">
          <div className="stat-value">{stats.resolved_today}</div>
          <div className="stat-label">Resolved Today</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/tickets')}>
          <div className="stat-value">{stats.sla_breached}</div>
          <div className="stat-label">SLA Breached</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Tickets by Priority</h3>
        <div className="priority-breakdown">
          {Object.entries(stats.tickets_by_priority).map(([label, count]) => (
            <div key={label} className="priority-item">
              <div className="priority-item-value">{count}</div>
              <div className="priority-item-label">{label}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Performance Metrics</h3>
        <div className="stats-grid" style={{ marginBottom: 0 }}>
          <div>
            <div className="stat-value" style={{ fontSize: '1.5rem' }}>{stats.avg_first_response_hours.toFixed(1)}h</div>
            <div className="stat-label">Avg First Response</div>
          </div>
          <div>
            <div className="stat-value" style={{ fontSize: '1.5rem' }}>{stats.avg_resolution_hours.toFixed(1)}h</div>
            <div className="stat-label">Avg Resolution Time</div>
          </div>
        </div>
      </div>
    </div>
  );
}