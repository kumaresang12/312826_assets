import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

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
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/waves?status=in_progress')}>
          <div className="stat-label">Waves in Progress</div>
          <div className="stat-value warning">{summary.waves_in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/waves?status=completed')}>
          <div className="stat-label">Waves Completed</div>
          <div className="stat-value success">{summary.waves_completed}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/bundles')}>
          <div className="stat-label">Total Bundles</div>
          <div className="stat-value">{summary.total_bundles}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/bundles?status=deployed')}>
          <div className="stat-label">Bundles Deployed</div>
          <div className="stat-value success">{summary.bundles_deployed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/bundles?status=pending')}>
          <div className="stat-label">Bundles Pending</div>
          <div className="stat-value">{summary.bundles_pending}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/executions')}>
          <div className="stat-label">Total Executions</div>
          <div className="stat-value">{summary.total_executions}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/executions?status=passed')}>
          <div className="stat-label">Executions Passed</div>
          <div className="stat-value success">{summary.executions_passed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/executions?status=failed')}>
          <div className="stat-label">Executions Failed</div>
          <div className="stat-value error">{summary.executions_failed}</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginTop: '1rem' }}>
        <div className="stat-label" style={{ marginBottom: '0.5rem' }}>Overall Progress</div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${summary.overall_progress_percent}%` }} />
        </div>
        <div style={{ textAlign: 'right', fontSize: '0.875rem', marginTop: '0.5rem', color: 'var(--color-text-muted)' }}>
          {summary.overall_progress_percent.toFixed(1)}%
        </div>
      </div>
    </div>
  );
}