import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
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
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card pending" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{summary.pending_count}</div>
        </div>
        <div className="stat-card in-progress" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.in_progress_count}</div>
        </div>
        <div className="stat-card migrated" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value">{summary.migrated_count}</div>
        </div>
        <div className="stat-card verified" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-label">Verified</div>
          <div className="stat-value">{summary.verified_count}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Completion</div>
          <div className="stat-value">{summary.completion_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Gates Passed</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.quality_gates_passed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Gates Failed</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.quality_gates_failed}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Performance Averages</h3>
        <div className="stats-grid">
          <div>
            <div className="stat-label">Avg FCP</div>
            <div className="stat-value" style={{ fontSize: '1.25rem' }}>{summary.avg_fcp !== null ? `${summary.avg_fcp.toFixed(0)} ms` : '-'}</div>
          </div>
          <div>
            <div className="stat-label">Avg LCP</div>
            <div className="stat-value" style={{ fontSize: '1.25rem' }}>{summary.avg_lcp !== null ? `${summary.avg_lcp.toFixed(0)} ms` : '-'}</div>
          </div>
          <div>
            <div className="stat-label">Avg Bundle Size</div>
            <div className="stat-value" style={{ fontSize: '1.25rem' }}>{summary.avg_bundle_size !== null ? `${summary.avg_bundle_size.toFixed(1)} KB` : '-'}</div>
          </div>
          <div>
            <div className="stat-label">Avg A11y Score</div>
            <div className="stat-value" style={{ fontSize: '1.25rem' }}>{summary.avg_a11y_score !== null ? `${summary.avg_a11y_score.toFixed(0)}%` : '-'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}