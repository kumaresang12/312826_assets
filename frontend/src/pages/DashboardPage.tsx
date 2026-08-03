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
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-value">{summary.total_modules}</div>
          <div className="stat-label">Total Modules</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-value">{summary.completed_modules}</div>
          <div className="stat-label">Completed Modules</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-value">{summary.in_progress_modules}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.overall_progress_percent}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-value">{summary.open_issues}</div>
          <div className="stat-label">Open Issues</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/issues?priority=p0')}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.p0_issues}</div>
          <div className="stat-label">P0 Issues</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.avg_lighthouse_score?.toFixed(0) ?? '-'}</div>
          <div className="stat-label">Avg Lighthouse Score</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.avg_test_coverage?.toFixed(1) ?? '-'}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.modules_passing_quality_gate}</div>
          <div className="stat-label">Passing Quality Gate</div>
        </div>
      </div>
    </div>
  );
}