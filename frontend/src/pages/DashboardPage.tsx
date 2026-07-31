import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchSummary = async () => {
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
    fetchSummary();
  }, []);
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="card"><div className="card-body"><span className="loading-spinner"></span> Loading...</div></div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      </div>
    );
  }
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={fetchSummary} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card clickable" onClick={() => navigate('/phases?status=in_progress')}>
          <div className="stat-label">Total Phases</div>
          <div className="stat-value">{summary.total_phases}</div>
          <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginTop: '0.25rem' }}>
            {summary.completed_phases} completed
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Current Phase</div>
          <div className="stat-value" style={{ fontSize: '1.25rem' }}>{summary.current_phase || 'N/A'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Features</div>
          <div className="stat-value">{summary.total_features}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/features?status=completed')}>
          <div className="stat-label">Features Completed</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.features_completed}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/features?status=in_progress')}>
          <div className="stat-label">Features In Progress</div>
          <div className="stat-value" style={{ color: 'var(--blue)' }}>{summary.features_in_progress}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Features Pending</div>
          <div className="stat-value" style={{ color: 'var(--gray-500)' }}>{summary.features_pending}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{summary.overall_progress_percent}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress_percent}%` }}></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Test Coverage</div>
          <div className="stat-value">{summary.current_test_coverage ?? '-'}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Lighthouse Score</div>
          <div className="stat-value">{summary.current_lighthouse_score ?? '-'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Accessibility Score</div>
          <div className="stat-value">{summary.current_accessibility_score ?? '-'}</div>
        </div>
      </div>
    </div>
  );
}