import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Migration Overview</h2>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/modules')}>
          <div className="stat-value">{summary.total_modules}</div>
          <div className="stat-label">Total Modules</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-value">{summary.completed_modules}</div>
          <div className="stat-label">Completed Modules</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-value">{summary.in_progress_modules}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/modules?status=blocked')}>
          <div className="stat-value">{summary.blocked_modules}</div>
          <div className="stat-label">Blocked</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{summary.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/tasks?status=done')}>
          <div className="stat-value">{summary.tasks_done}</div>
          <div className="stat-label">Tasks Done</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{summary.tasks_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{summary.tasks_overdue}</div>
          <div className="stat-label">Overdue</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-value">{summary.overall_progress}%</div>
          <div className="stat-label">Overall Progress</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress}%` }}></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.avg_test_coverage.toFixed(1)}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">Phase {summary.current_phase}</div>
          <div className="stat-label">Current Phase</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{summary.team_members_active}</div>
          <div className="stat-label">Active Team Members</div>
        </div>
      </div>
    </div>
  );
}