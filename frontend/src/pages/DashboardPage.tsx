import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics } from '../api-client';
import type { DashboardResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('30d');

  const loadMetrics = async (selectedPeriod: string = '30d') => {
    try {
      setLoading(true);
      const data = await get_dashboard_metrics(selectedPeriod);
      setMetrics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics(period);
  }, [period]);

  const handleRefresh = () => {
    loadMetrics(period);
  };

  const handleCardClick = (path: string) => {
    navigate(path);
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{height: '80px'}}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="card">
          <div className="card-body">
            <p style={{color: 'var(--error-color)'}}>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
          <select 
            className="form-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
          <button className="btn btn-secondary" onClick={handleRefresh}>
            Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleCardClick('/requests')}>
          <div className="stat-value">{metrics.total_requests}</div>
          <div className="stat-label">Total Requests</div>
        </div>
        <div className="stat-card" onClick={() => handleCardClick('/approvals?status=pending')}>
          <div className="stat-value">{metrics.pending_approvals}</div>
          <div className="stat-label">Pending Approvals</div>
        </div>
        <div className="stat-card" onClick={() => handleCardClick('/assignments?status=in_progress')}>
          <div className="stat-value">{metrics.active_assignments}</div>
          <div className="stat-label">Active Assignments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(metrics.completion_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{metrics.avg_approval_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg. Approval Time</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">${metrics.monthly_cost.toLocaleString()}</div>
          <div className="stat-label">Monthly Cost</div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h3 style={{marginBottom: '1.5rem'}}>Status Breakdown</h3>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem'}}>
            {Object.entries(metrics.status_breakdown).map(([status, count]) => (
              <div key={status} style={{textAlign: 'center'}}>
                <div style={{fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.25rem'}}>
                  {count}
                </div>
                <div style={{fontSize: '0.875rem', color: 'var(--gray-600)', textTransform: 'capitalize'}}>
                  {status.replace('_', ' ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {metrics.request_trend.length > 0 && (
        <div className="card">
          <div className="card-body">
            <h3 style={{marginBottom: '1.5rem'}}>Request Trend</h3>
            <div style={{display: 'flex', gap: '0.5rem', alignItems: 'end', height: '200px'}}>
              {metrics.request_trend.map((item, index) => (
                <div key={index} style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}>
                  <div style={{
                    backgroundColor: 'var(--primary-color)',
                    width: '100%',
                    height: `${Math.max(item.count * 20, 10)}px`,
                    borderRadius: '2px'
                  }}></div>
                  <div style={{fontSize: '0.75rem', color: 'var(--gray-600)'}}>
                    {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                  <div style={{fontSize: '0.75rem', fontWeight: 'bold'}}>{item.count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}