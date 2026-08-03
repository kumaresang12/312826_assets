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
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card no-action">
          <div className="stat-label">Test Pass Rate</div>
          <div className="stat-value">{summary.test_pass_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card no-action">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{summary.average_test_coverage !== null ? `${summary.average_test_coverage.toFixed(1)}%` : 'N/A'}</div>
        </div>
      </div>
      <div className="card breakdown-section">
        <h3 className="breakdown-title">Components by Status</h3>
        <div className="breakdown-grid">
          <div className="breakdown-item">
            <div className="breakdown-label">Pending</div>
            <div className="breakdown-value">{summary.components_by_status.pending ?? 0}</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">In Progress</div>
            <div className="breakdown-value">{summary.components_by_status.in_progress ?? 0}</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">Migrated</div>
            <div className="breakdown-value">{summary.components_by_status.migrated ?? 0}</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">Tested</div>
            <div className="breakdown-value">{summary.components_by_status.tested ?? 0}</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">Deployed</div>
            <div className="breakdown-value">{summary.components_by_status.deployed ?? 0}</div>
          </div>
        </div>
      </div>
      <div className="card breakdown-section">
        <h3 className="breakdown-title">Defects by Severity</h3>
        <div className="breakdown-grid">
          <div className="breakdown-item">
            <div className="breakdown-label">Critical</div>
            <div className="breakdown-value" style={{ color: 'var(--severity-critical)' }}>{summary.defects_by_severity.critical ?? 0}</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">High</div>
            <div className="breakdown-value" style={{ color: 'var(--severity-high)' }}>{summary.defects_by_severity.high ?? 0}</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">Medium</div>
            <div className="breakdown-value" style={{ color: 'var(--severity-medium)' }}>{summary.defects_by_severity.medium ?? 0}</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">Low</div>
            <div className="breakdown-value">{summary.defects_by_severity.low ?? 0}</div>
          </div>
        </div>
      </div>
    </div>
  );
}