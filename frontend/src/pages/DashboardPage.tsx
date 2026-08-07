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
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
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
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/tickets')}>
          <div className="stat-value">{stats.total_tickets}</div>
          <div className="stat-label">Total Tickets</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/tickets?status=open')}>
          <div className="stat-value">{stats.open_tickets}</div>
          <div className="stat-label">Open Tickets</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats.sla_compliance_rate.toFixed(1)}%</div>
          <div className="stat-label">SLA Compliance</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avg_resolution_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Resolution Time</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card danger" onClick={() => navigate('/tickets?priority=p1')}>
          <div className="stat-value">{stats.tickets_by_priority.p1}</div>
          <div className="stat-label">P1 - Critical</div>
        </div>
        <div className="stat-card" style={{ borderLeftColor: '#f97316' }} onClick={() => navigate('/tickets?priority=p2')}>
          <div className="stat-value">{stats.tickets_by_priority.p2}</div>
          <div className="stat-label">P2 - High</div>
        </div>
        <div className="stat-card" style={{ borderLeftColor: '#eab308' }} onClick={() => navigate('/tickets?priority=p3')}>
          <div className="stat-value">{stats.tickets_by_priority.p3}</div>
          <div className="stat-label">P3 - Medium</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets?priority=p4')}>
          <div className="stat-value">{stats.tickets_by_priority.p4}</div>
          <div className="stat-label">P4 - Low</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="card-header">Tickets by Status</div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <div><span className="pill pill-new">New</span> {stats.tickets_by_status.new}</div>
              <div><span className="pill pill-open">Open</span> {stats.tickets_by_status.open}</div>
              <div><span className="pill pill-in_progress">In Progress</span> {stats.tickets_by_status.in_progress}</div>
              <div><span className="pill pill-waiting_on_customer">Waiting</span> {stats.tickets_by_status.waiting_on_customer}</div>
              <div><span className="pill pill-escalated">Escalated</span> {stats.tickets_by_status.escalated}</div>
              <div><span className="pill pill-resolved">Resolved</span> {stats.tickets_by_status.resolved}</div>
              <div><span className="pill pill-closed">Closed</span> {stats.tickets_by_status.closed}</div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Agent Availability</div>
          <div className="card-body">
            <div className="stat-value">{stats.available_agents} / {stats.total_agents}</div>
            <div className="stat-label">Agents Available</div>
          </div>
        </div>
      </div>
    </div>
  );
}