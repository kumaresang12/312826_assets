import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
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
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{summary.completed_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.in_progress_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">P0/P1 Defects</div>
          <div className="stat-value">{summary.p0_p1_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Test Coverage</div>
          <div className="stat-value">{summary.latest_test_coverage !== null ? `${summary.latest_test_coverage.toFixed(1)}%` : '-'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Performance Score</div>
          <div className="stat-value">{summary.latest_performance_score !== null ? summary.latest_performance_score.toFixed(1) : '-'}</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Migration Progress</h3>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${summary.migration_progress_percent}%` }} />
        </div>
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          {summary.migration_progress_percent.toFixed(1)}% complete
        </p>
      </div>
    </div>
  );
}