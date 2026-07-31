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

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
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
        <h1 className="page-title">Migration Overview</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>
      <div className="stat-grid">
        <div className="stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.components_completed}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.components_in_progress}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value">{stats.components_blocked}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card primary" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Tasks Completed</div>
          <div className="stat-value">{stats.tasks_completed}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.tasks_overdue}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card info" onClick={() => navigate('/team')}>
          <div className="stat-label">Active Team Members</div>
          <div className="stat-value">{stats.team_members_active}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/team?certification_status=certified')}>
          <div className="stat-label">Certified Members</div>
          <div className="stat-value">{stats.team_members_certified}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <h3 style={{ marginBottom: '16px' }}>Hours Summary</h3>
        <div style={{ display: 'flex', gap: '48px' }}>
          <div>
            <div className="stat-label">Estimated Hours</div>
            <div style={{ fontSize: '24px', fontWeight: 600 }}>{stats.total_estimated_hours}</div>
          </div>
          <div>
            <div className="stat-label">Actual Hours</div>
            <div style={{ fontSize: '24px', fontWeight: 600 }}>{stats.total_actual_hours}</div>
          </div>
          <div>
            <div className="stat-label">Completion</div>
            <div style={{ fontSize: '24px', fontWeight: 600 }}>{stats.completion_percentage.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}