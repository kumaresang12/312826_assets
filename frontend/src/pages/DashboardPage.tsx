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
  const statusCards = [
    { key: 'pending', label: 'Pending', value: summary.components_by_status.pending },
    { key: 'in_progress', label: 'In Progress', value: summary.components_by_status.in_progress },
    { key: 'migrated', label: 'Migrated', value: summary.components_by_status.migrated },
    { key: 'verified', label: 'Verified', value: summary.components_by_status.verified },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>↻ Refresh</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        {statusCards.map((card) => (
          <div
            key={card.key}
            className={`stat-card ${card.key}`}
            onClick={() => navigate(`/components?status=${card.key}`)}
          >
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
      <div className="stat-grid">
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--gray-600)', textTransform: 'uppercase' }}>Components by Phase</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
            {Object.entries(summary.components_by_phase).map(([phase, count]) => (
              <div key={phase} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '24px', fontWeight: '700' }}>{count}</div>
                <div style={{ fontSize: '12px', color: 'var(--gray-500)' }}>{phase.replace('_', ' ').toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--gray-600)', textTransform: 'uppercase' }}>Quality Metrics</h3>
          <div className="detail-row">
            <span className="detail-label">Average Coverage</span>
            <span className="detail-value">{summary.avg_coverage.toFixed(1)}%</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Avg Lighthouse Score</span>
            <span className="detail-value">{summary.avg_lighthouse_score.toFixed(1)}</span>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--gray-600)', textTransform: 'uppercase' }}>Test Runs</h3>
          <div className="detail-row">
            <span className="detail-label">Total Runs</span>
            <span className="detail-value">{summary.total_test_runs ?? 0}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Passed</span>
            <span className="detail-value" style={{ color: 'var(--success)' }}>{summary.passed_test_runs ?? 0}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Failed</span>
            <span className="detail-value" style={{ color: 'var(--danger)' }}>{summary.failed_test_runs ?? 0}</span>
          </div>
        </div>
      </div>
    </div>
  );
}