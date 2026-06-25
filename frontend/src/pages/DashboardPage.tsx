import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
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
  useEffect(() => { loadSummary(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value primary">{summary.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{summary.completed_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value primary">{summary.in_progress_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value danger">{summary.blocked_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue</div>
          <div className="stat-value danger">{summary.overdue_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completion</div>
          <div className="stat-value success">{summary.completion_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{summary.total_team_members}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total FTE</div>
          <div className="stat-value">{summary.total_fte.toFixed(1)}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Tasks by Phase</h3>
        <div className="phase-grid">
          <div className="phase-item" onClick={() => navigate('/tasks?phase=phase_1')}>
            <div className="phase-label">Phase 1</div>
            <div className="phase-value">{summary.tasks_by_phase.phase_1}</div>
          </div>
          <div className="phase-item" onClick={() => navigate('/tasks?phase=phase_2')}>
            <div className="phase-label">Phase 2</div>
            <div className="phase-value">{summary.tasks_by_phase.phase_2}</div>
          </div>
          <div className="phase-item" onClick={() => navigate('/tasks?phase=phase_3')}>
            <div className="phase-label">Phase 3</div>
            <div className="phase-value">{summary.tasks_by_phase.phase_3}</div>
          </div>
          <div className="phase-item" onClick={() => navigate('/tasks?phase=phase_4')}>
            <div className="phase-label">Phase 4</div>
            <div className="phase-value">{summary.tasks_by_phase.phase_4}</div>
          </div>
        </div>
      </div>
      <div className="card">
        <h3>Latest Quality Metrics</h3>
        <div className="metrics-grid">
          <div className="metric-item">
            <div className="metric-label">Test Coverage</div>
            <div className="metric-value">{summary.latest_metrics.test_coverage?.toFixed(1) ?? '-'}%</div>
          </div>
          <div className="metric-item">
            <div className="metric-label">Bundle Size</div>
            <div className="metric-value">{summary.latest_metrics.bundle_size?.toFixed(0) ?? '-'} KB</div>
          </div>
          <div className="metric-item">
            <div className="metric-label">Load Time</div>
            <div className="metric-value">{summary.latest_metrics.load_time?.toFixed(2) ?? '-'}s</div>
          </div>
          <div className="metric-item">
            <div className="metric-label">Lighthouse</div>
            <div className="metric-value">{summary.latest_metrics.lighthouse_score?.toFixed(0) ?? '-'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}