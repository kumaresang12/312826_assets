import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
const DashboardPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!stats) return null;
  const passedTests = stats.test_cases_by_status.passed;
  const totalTests = stats.total_test_cases;
  const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
          <div className="stat-breakdown">
            {Object.entries(stats.applications_by_status).map(([status, count]) => (
              <span
                key={status}
                className="stat-item"
                onClick={(e) => { e.stopPropagation(); navigate(`/applications?status=${status}`); }}
                style={{ cursor: 'pointer' }}
              >
                {status.replace('_', ' ')}: {count}
              </span>
            ))}
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-label">Total Test Cases</div>
          <div className="stat-value">{stats.total_test_cases}</div>
          <div className="stat-breakdown">
            {Object.entries(stats.test_cases_by_status).map(([status, count]) => (
              <span key={status} className="stat-item">{status}: {count}</span>
            ))}
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-label">Test Pass Rate</div>
          <div className="stat-value">{passRate}%</div>
          <div className="stat-breakdown">
            <span className="stat-item">{passedTests} / {totalTests} passed</span>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/support-tickets?status=open')}>
          <div className="stat-label">Open Tickets</div>
          <div className="stat-value">{stats.open_tickets}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/support-tickets?severity=critical')}>
          <div className="stat-label">Critical Tickets</div>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.critical_tickets}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/support-tickets')}>
          <div className="stat-label">Total Support Tickets</div>
          <div className="stat-value">{stats.total_support_tickets}</div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;