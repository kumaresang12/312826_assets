import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadSummary = async () => {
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
    loadSummary();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="refresh-btn" onClick={loadSummary} title="Refresh">🔄</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">Modules In Progress</div>
          <div className="stat-value">{summary.modules_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-label">Modules Completed</div>
          <div className="stat-value">{summary.modules_completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{summary.overall_progress_percent?.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress_percent}%` }} />
          </div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=done')}>
          <div className="stat-label">Tasks Done</div>
          <div className="stat-value">{summary.tasks_done}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Tasks Blocked</div>
          <div className="stat-value" style={{ color: summary.tasks_blocked > 0 ? 'var(--danger)' : undefined }}>{summary.tasks_blocked}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Tasks Overdue</div>
          <div className="stat-value" style={{ color: summary.tasks_overdue > 0 ? 'var(--danger)' : undefined }}>{summary.tasks_overdue}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/team?is_active=true')}>
          <div className="stat-label">Active Team Members</div>
          <div className="stat-value">{summary.team_members_active}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team?is_active=true')}>
          <div className="stat-label">Team Trained</div>
          <div className="stat-value">{summary.team_members_trained}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{summary.average_test_coverage?.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}