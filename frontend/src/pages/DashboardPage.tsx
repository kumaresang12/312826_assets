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
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Loading dashboard...</span>
      </div>
    );
  }
  if (error) {
    return <div className="toast error">{error}</div>;
  }
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="refresh-btn" onClick={loadSummary} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=rolling_out')}>
          <div className="stat-label">Active Deployments</div>
          <div className="stat-value info">{summary.active_deployments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=completed')}>
          <div className="stat-label">Completed Deployments</div>
          <div className="stat-value success">{summary.completed_deployments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=failed')}>
          <div className="stat-label">Failed Deployments</div>
          <div className="stat-value error">{summary.failed_deployments}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{summary.average_test_coverage?.toFixed(1) ?? 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Bundle Size</div>
          <div className="stat-value">{summary.average_bundle_size_kb?.toFixed(0) ?? 0} KB</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg LCP</div>
          <div className="stat-value">{summary.average_lcp_seconds?.toFixed(2) ?? 0}s</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Pass Rate</div>
          <div className="stat-value success">{summary.quality_pass_rate?.toFixed(1) ?? 0}%</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Modules by Status</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Pending</div>
              <div className="detail-value"><span className="pill pill-gray">{summary.modules_by_status?.pending ?? 0}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">In Progress</div>
              <div className="detail-value"><span className="pill pill-blue">{summary.modules_by_status?.in_progress ?? 0}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Testing</div>
              <div className="detail-value"><span className="pill pill-yellow">{summary.modules_by_status?.testing ?? 0}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Deployed</div>
              <div className="detail-value"><span className="pill pill-purple">{summary.modules_by_status?.deployed ?? 0}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Stable</div>
              <div className="detail-value"><span className="pill pill-green">{summary.modules_by_status?.stable ?? 0}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}