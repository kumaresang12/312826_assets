import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, Phase } from '../types';

const phaseLabels: Record<Phase, string> = {
  phase_1: 'Phase 1: Foundation',
  phase_2: 'Phase 2: Core Migration',
  phase_3: 'Phase 3: Feature Migration',
  phase_4: 'Phase 4: Completion',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!summary) return null;

  const progressColor = summary.overall_progress < 34 ? 'red' : summary.overall_progress < 67 ? 'yellow' : 'green';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value">{summary.components_completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value">{summary.components_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-value">{summary.components_blocked}</div>
          <div className="stat-label">Blocked</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{summary.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/tasks?status=done')}>
          <div className="stat-value">{summary.tasks_done}</div>
          <div className="stat-label">Tasks Done</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{summary.tasks_overdue}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <span className="card-title">Overall Progress</span>
          <span>{summary.overall_progress}%</span>
        </div>
        <div className="progress-bar">
          <div className={`progress-fill ${progressColor}`} style={{ width: `${summary.overall_progress}%` }} />
        </div>
        <div className="progress-text" style={{ marginTop: '0.5rem' }}>
          Current Phase: {phaseLabels[summary.current_phase]}
        </div>
      </div>
      <div className="card">
        <div className="card-title" style={{ marginBottom: '1rem' }}>Latest Metrics</div>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{summary.latest_metrics.page_load ?? '-'}</div>
            <div className="stat-label">Page Load (s)</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.latest_metrics.bundle_size ?? '-'}</div>
            <div className="stat-label">Bundle Size (KB)</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.latest_metrics.lighthouse ?? '-'}</div>
            <div className="stat-label">Lighthouse Score</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.latest_metrics.test_coverage ?? '-'}</div>
            <div className="stat-label">Test Coverage (%)</div>
          </div>
        </div>
      </div>
    </div>
  );
}