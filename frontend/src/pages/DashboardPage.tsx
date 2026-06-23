import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, ForecastResponse } from '../types';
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
  const formatCurrency = (value: number, currency: string) => {
    return `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray',
      in_review: 'pill-blue',
      approved: 'pill-green',
      archived: 'pill-gray-dark'
    };
    return map[status] || 'pill-gray';
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><div className="card-body" style={{ color: 'var(--color-error)' }}>{error}</div></div>;
  }
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>🔄 Refresh</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/forecasts')}>
          <div className="stat-value">{summary.total_forecasts}</div>
          <div className="stat-label">Total Forecasts</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/forecasts?status=draft')}>
          <div className="stat-value">{summary.forecasts_by_status.draft}</div>
          <div className="stat-label">Draft Forecasts</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/forecasts?status=in_review')}>
          <div className="stat-value">{summary.forecasts_by_status.in_review}</div>
          <div className="stat-label">In Review</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/forecasts?status=approved')}>
          <div className="stat-value">{summary.forecasts_by_status.approved}</div>
          <div className="stat-label">Approved</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-value">{summary.total_test_cases}</div>
          <div className="stat-label">Total Test Cases</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?status=pending')}>
          <div className="stat-value">{summary.test_cases_by_status.pending}</div>
          <div className="stat-label">Pending Tests</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?status=passed')}>
          <div className="stat-value">{summary.test_cases_by_status.passed}</div>
          <div className="stat-label">Passed Tests</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?status=failed')}>
          <div className="stat-value">{summary.test_cases_by_status.failed}</div>
          <div className="stat-label">Failed Tests</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Test Pass Rate</div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="progress-bar" style={{ flex: 1 }}>
              <div className="progress-fill" style={{ width: `${summary.test_pass_rate}%` }}></div>
            </div>
            <span style={{ fontWeight: 600 }}>{summary.test_pass_rate.toFixed(1)}%</span>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Forecasts</div>
        <div className="card-body" style={{ padding: 0 }}>
          {summary.recent_forecasts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No recent forecasts</div>
              <button className="btn btn-primary" onClick={() => navigate('/forecasts')}>
                Create Forecast
              </button>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Forecast #</th>
                  <th>Name</th>
                  <th>Business Unit</th>
                  <th>Target Value</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_forecasts.map((forecast: ForecastResponse) => (
                  <tr
                    key={forecast.id}
                    onClick={() => navigate(`/forecasts/${forecast.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>{forecast.forecast_number}</td>
                    <td>{forecast.name}</td>
                    <td>{forecast.business_unit}</td>
                    <td>{formatCurrency(forecast.target_value, forecast.currency)}</td>
                    <td><span className={`pill ${getStatusPillClass(forecast.status)}`}>{forecast.status.replace('_', ' ')}</span></td>
                    <td>{formatDate(forecast.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}