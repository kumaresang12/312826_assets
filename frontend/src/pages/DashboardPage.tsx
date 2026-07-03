import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardAnalyticsResponse, DashboardAnalyticsParams } from '../types';
import { get_dashboard_analytics } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<DashboardAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardAnalyticsParams>({});

  const loadAnalytics = async (params: DashboardAnalyticsParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_analytics(params);
      setAnalytics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(filters);
  }, [filters]);

  const handleRefresh = () => {
    loadAnalytics(filters);
  };

  if (loading && !analytics) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of auto parts request activity</p>
        </div>
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of auto parts request activity</p>
        </div>
        <div className="error-message">
          Error loading dashboard: {error}
        </div>
      </div>
    );
  }

  if (!analytics) {
    return null;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of auto parts request activity</p>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="filters-grid" style={{ display: 'flex', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.start_date || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, start_date: e.target.value || undefined }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.end_date || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, end_date: e.target.value || undefined }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Company ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="Filter by company"
                value={filters.company_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, company_id: e.target.value || undefined }))}
              />
            </div>
          </div>
        </div>
        <div className="toolbar-right">
          <button className="btn btn-secondary" onClick={handleRefresh} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/requests')}>
          <div className="stat-value">{analytics.total_requests}</div>
          <div className="stat-label">Total Requests</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/requests?status=pending')}>
          <div className="stat-value">{analytics.pending_requests}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/requests?urgency=urgent')}>
          <div className="stat-value">{analytics.urgent_requests}</div>
          <div className="stat-label">Urgent Requests</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/quotes')}>
          <div className="stat-value">{analytics.total_quotes}</div>
          <div className="stat-label">Total Quotes</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{(analytics.conversion_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Conversion Rate</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{analytics.avg_response_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Response Time</div>
        </div>
      </div>

      {analytics.request_trends && analytics.request_trends.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Request Trends</h2>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Requests</th>
                </tr>
              </thead>
              <tbody>
                {analytics.request_trends.map((trend, index) => (
                  <tr key={index}>
                    <td>{new Date(trend.date).toLocaleDateString()}</td>
                    <td>{trend.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}