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
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card no-click">
          <div className="stat-value">{summary.total_waves}</div>
          <div className="stat-label">Total Waves</div>
        </div>
        <div className="card stat-card no-click">
          <div className="stat-value">{summary.waves_completed}</div>
          <div className="stat-label">Waves Completed</div>
        </div>
        <div className="card stat-card no-click">
          <div className="stat-value">{summary.waves_in_progress}</div>
          <div className="stat-label">Waves In Progress</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-value">{summary.components_migrated}</div>
          <div className="stat-label">Components Migrated</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-value">{summary.components_verified}</div>
          <div className="stat-label">Components Verified</div>
        </div>
        <div className="card stat-card no-click">
          <div className="stat-value">{summary.components_pending}</div>
          <div className="stat-label">Components Pending</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '12px' }}>Overall Progress</h3>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${summary.overall_progress_percent ?? 0}%` }} />
        </div>
        <p style={{ marginTop: '8px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          {(summary.overall_progress_percent ?? 0).toFixed(1)}% complete
        </p>
      </div>
      <div className="stats-grid">
        <div className="card stat-card no-click">
          <div className="stat-value">{(summary.avg_unit_coverage ?? 0).toFixed(1)}%</div>
          <div className="stat-label">Avg Unit Coverage</div>
        </div>
        <div className="card stat-card no-click">
          <div className="stat-value">{(summary.avg_integration_coverage ?? 0).toFixed(1)}%</div>
          <div className="stat-label">Avg Integration Coverage</div>
        </div>
        <div className="card stat-card no-click">
          <div className="stat-value">{(summary.avg_e2e_coverage ?? 0).toFixed(1)}%</div>
          <div className="stat-label">Avg E2E Coverage</div>
        </div>
      </div>
      <div className="stats-grid" style={{ marginTop: '24px' }}>
        <div className="card stat-card no-click">
          <div className="stat-value">{(summary.total_estimated_hours ?? 0).toFixed(0)}h</div>
          <div className="stat-label">Total Estimated Hours</div>
        </div>
        <div className="card stat-card no-click">
          <div className="stat-value">{(summary.total_actual_hours ?? 0).toFixed(0)}h</div>
          <div className="stat-label">Total Actual Hours</div>
        </div>
      </div>
    </div>
  );
}