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
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card clickable" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value">{summary.critical_defects}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/test-cases?result=failed')}>
          <div className="stat-label">Failed Tests</div>
          <div className="stat-value">{summary.test_cases_by_result.failed}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="card-body">
            <h3 style={{ marginBottom: '1rem' }}>Applications by Status</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-gray">Pending</span>
                <span>{summary.applications_by_status.pending}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-blue">In Progress</span>
                <span>{summary.applications_by_status.in_progress}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-yellow">Testing</span>
                <span>{summary.applications_by_status.testing}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-green">Completed</span>
                <span>{summary.applications_by_status.completed}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-purple">Warranty</span>
                <span>{summary.applications_by_status.warranty}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h3 style={{ marginBottom: '1rem' }}>Test Cases by Result</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-gray">Pending</span>
                <span>{summary.test_cases_by_result.pending}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-green">Passed</span>
                <span>{summary.test_cases_by_result.passed}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-red">Failed</span>
                <span>{summary.test_cases_by_result.failed}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="pill pill-yellow">Skipped</span>
                <span>{summary.test_cases_by_result.skipped}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h3 style={{ marginBottom: '1rem' }}>Defects Overview</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total Defects</span>
                <span style={{ fontWeight: 600 }}>{summary.total_defects}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Open</span>
                <span style={{ fontWeight: 600 }}>{summary.open_defects}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Critical</span>
                <span style={{ fontWeight: 600, color: 'var(--color-error)' }}>{summary.critical_defects}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h3 style={{ marginBottom: '1rem' }}>Test Cases Overview</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total Test Cases</span>
                <span style={{ fontWeight: 600 }}>{summary.total_test_cases}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Pass Rate</span>
                <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>
                  {summary.total_test_cases > 0 
                    ? Math.round((summary.test_cases_by_result.passed / summary.total_test_cases) * 100) 
                    : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}