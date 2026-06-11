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
        setLoading(true);
        const data = await get_dashboard_stats();
        setStats(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of your worklist and projects</p>
          </div>
        </div>
        <div className="stats-grid">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="skeleton" style={{ width: '60%', height: '14px', marginBottom: '12px' }} />
              <div className="skeleton" style={{ width: '40%', height: '36px' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Unable to load dashboard</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your worklist and projects</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/worklist')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats?.total_tasks ?? 0}</div>
          <div className="stat-icon" style={{ background: 'var(--color-accent-glow)' }}>📋</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/worklist?status=Mark%20as%20completed')}>
          <div className="stat-label">Pending Tasks</div>
          <div className="stat-value">{stats?.pending_tasks ?? 0}</div>
          <div className="stat-icon" style={{ background: 'var(--color-warning-bg)' }}>⏳</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/worklist?status=Completed')}>
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value">{stats?.completed_tasks ?? 0}</div>
          <div className="stat-icon" style={{ background: 'var(--color-success-bg)' }}>✓</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/projects')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats?.active_projects ?? 0}</div>
          <div className="stat-icon" style={{ background: 'var(--color-info-bg)' }}>📁</div>
        </div>
        <div className="stat-card purple" onClick={() => navigate('/clients')}>
          <div className="stat-label">Active Clients</div>
          <div className="stat-value">{stats?.active_clients ?? 0}</div>
          <div className="stat-icon" style={{ background: 'var(--color-purple-bg)' }}>👥</div>
        </div>
      </div>
      <div style={{ marginTop: '40px' }}>
        <h2 className="section-title">Tasks by Type</h2>
        <div className="type-cards">
          <div className="stat-card info" onClick={() => navigate('/worklist?task_type=Review')}>
            <div className="stat-label">Review</div>
            <div className="stat-value">{stats?.tasks_by_type?.review ?? 0}</div>
          </div>
          <div className="stat-card purple" onClick={() => navigate('/worklist?task_type=Approve')}>
            <div className="stat-label">Approve</div>
            <div className="stat-value">{stats?.tasks_by_type?.approve ?? 0}</div>
          </div>
          <div className="stat-card orange" onClick={() => navigate('/worklist?task_type=Input%20Required')}>
            <div className="stat-label">Input Required</div>
            <div className="stat-value">{stats?.tasks_by_type?.input_required ?? 0}</div>
          </div>
        </div>
      </div>
    </div>
  );
}