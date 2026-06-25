import { useState, useEffect } from 'react';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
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
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return <div className="empty-state">Error: {error}</div>;
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          🔄 Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.modules_completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value primary">{stats.modules_in_progress}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.modules_pending}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Blocked</div>
          <div className="stat-value danger">{stats.modules_blocked}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value primary">{stats.overall_progress_percent.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.overall_progress_percent}%` }}></div>
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Completed</div>
          <div className="stat-value success">{stats.tasks_completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Overdue</div>
          <div className="stat-value danger">{stats.tasks_overdue}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value primary">{stats.average_test_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Gates Passed</div>
          <div className="stat-value success">{stats.quality_gates_passed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Gates Failed</div>
          <div className="stat-value danger">{stats.quality_gates_failed}</div>
        </div>
      </div>
    </div>
  );
}