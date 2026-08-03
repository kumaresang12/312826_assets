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
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><h3>Error loading dashboard</h3><p>{error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card primary" onClick={() => navigate('/applications')}>
          <div className="stat-value">{stats.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="card stat-card success" onClick={() => navigate('/applications?status=completed')}>
          <div className="stat-value">{stats.completed_applications}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="card stat-card info" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-value">{stats.in_progress_applications}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/applications?status=pending')}>
          <div className="stat-value">{stats.pending_applications}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="card stat-card primary" onClick={() => navigate('/waves')}>
          <div className="stat-value">{stats.total_waves}</div>
          <div className="stat-label">Total Waves</div>
        </div>
        <div className="card stat-card info" onClick={() => navigate('/waves?status=active')}>
          <div className="stat-value">{stats.active_waves}</div>
          <div className="stat-label">Active Waves</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-value">{stats.open_defects}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-value">{stats.critical_defects}</div>
          <div className="stat-label">Critical Defects</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Overall Migration Progress</h3>
        <div className="progress-bar" style={{ height: '1.5rem' }}>
          <div className="progress-fill" style={{ width: `${stats.overall_completion_percentage}%` }} />
        </div>
        <p style={{ marginTop: '0.5rem', textAlign: 'center', fontWeight: 600 }}>{stats.overall_completion_percentage}% Complete</p>
      </div>
    </div>
  );
}