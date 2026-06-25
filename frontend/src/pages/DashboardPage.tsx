import { useEffect, useState } from 'react';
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
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=in_progress')} style={{ cursor: 'pointer' }}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.projects_in_progress}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/projects?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.projects_completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Completion</div>
          <div className="stat-value">{stats.average_completion_percentage.toFixed(1)}%</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{stats.total_waves}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Waves Completed</div>
          <div className="stat-value">{stats.waves_completed}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Validations Passed</div>
          <div className="stat-value">{stats.validations_passed}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Validations Failed</div>
          <div className="stat-value">{stats.validations_failed}</div>
        </div>
      </div>
    </div>
  );
}