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
  if (loading) return <div className="card">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/leads')}>
          <div className="stat-label">Total Leads</div>
          <div className="stat-value">{stats.total_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/review')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.pending_review_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>{stats.in_progress_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Qualified</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.qualified_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Disqualified</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.disqualified_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg. Quality Score</div>
          <div className="stat-value">{stats.average_quality_score.toFixed(1)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Submitted Today</div>
          <div className="stat-value">{stats.leads_submitted_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Assigned Today</div>
          <div className="stat-value">{stats.leads_assigned_today}</div>
        </div>
      </div>
    </div>
  );
}