import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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

  if (loading) return <div className="card">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;

  return (
    <div>
      <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_agents}</div>
          <div className="stat-label">Total Agents</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.published_agents}</div>
          <div className="stat-label">Published Agents</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.draft_agents}</div>
          <div className="stat-label">Draft Agents</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.total_projects}</div>
          <div className="stat-label">Total Projects</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pending_tasks}</div>
          <div className="stat-label">Pending Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completed_tasks}</div>
          <div className="stat-label">Completed Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.total_favorites}</div>
          <div className="stat-label">Total Favorites</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => navigate('/agents/create')}>Create Agent</button>
          <button className="btn btn-secondary" onClick={() => navigate('/marketplace')}>Browse Marketplace</button>
        </div>
        <div className="quick-links" style={{ marginTop: '1.5rem' }}>
          <a className="quick-link" onClick={() => navigate('/projects')} style={{ cursor: 'pointer' }}>View All Projects →</a>
          <a className="quick-link" onClick={() => navigate('/worklist')} style={{ cursor: 'pointer' }}>View Worklist →</a>
        </div>
      </div>
    </div>
  );
}