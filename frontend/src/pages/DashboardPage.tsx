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
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{summary.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-value" style={{ color: 'var(--defect-open)' }}>{summary.open_defects}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-value" style={{ color: 'var(--severity-critical)' }}>{summary.critical_defects}</div>
          <div className="stat-label">Critical Defects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?result=failed')}>
          <div className="stat-value" style={{ color: 'var(--result-failed)' }}>{summary.failed_test_cases}</div>
          <div className="stat-label">Failed Tests</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Applications by Status</h3>
          {Object.entries(summary.applications_by_status).map(([status, count]) => (
            <div className="detail-row" key={status}>
              <span className="detail-label">{status.replace('_', ' ')}</span>
              <span className={`pill pill-${status}`}>{count}</span>
            </div>
          ))}
        </div>
        <div className="detail-section">
          <h3>Applications by Wave</h3>
          {Object.entries(summary.applications_by_wave).map(([wave, count]) => (
            <div className="detail-row" key={wave}>
              <span className="detail-label">{wave.replace('_', ' ').toUpperCase()}</span>
              <span className={`pill pill-${wave.replace('_', '-')}`}>{count}</span>
            </div>
          ))}
        </div>
        <div className="detail-section">
          <h3>Testing Summary</h3>
          <div className="detail-row">
            <span className="detail-label">Total Test Cases</span>
            <span className="detail-value">{summary.total_test_cases}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Passed</span>
            <span className="pill pill-passed">{summary.passed_test_cases}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Failed</span>
            <span className="pill pill-failed">{summary.failed_test_cases}</span>
          </div>
        </div>
        <div className="detail-section">
          <h3>Defects Overview</h3>
          <div className="detail-row">
            <span className="detail-label">Total Defects</span>
            <span className="detail-value">{summary.total_defects}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Open</span>
            <span className="pill pill-open">{summary.open_defects}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Critical</span>
            <span className="pill pill-critical">{summary.critical_defects}</span>
          </div>
        </div>
      </div>
    </div>
  );
}