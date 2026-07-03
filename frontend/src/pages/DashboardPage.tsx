import { useState, useEffect } from 'react';
import { get_analytics_dashboard } from '../api-client';
import { AnalyticsDashboardResponse } from '../types';

export default function DashboardPage() {
  const [data, setData] = useState<AnalyticsDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const response = await get_analytics_dashboard(params);
      setData(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [dateFrom, dateTo]);

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Analytics Dashboard</h1>
          <p className="page-subtitle">Overview of your product launch metrics</p>
        </div>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Analytics Dashboard</h1>
          <p className="page-subtitle">Overview of your product launch metrics</p>
        </div>
        <div className="card">
          <div className="error-message">{error}</div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Analytics Dashboard</h1>
        <p className="page-subtitle">Overview of your product launch metrics</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Date From</label>
            <input
              className="input"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Date To</label>
            <input
              className="input"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <button className="btn btn-secondary" onClick={loadDashboard}>
            Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Leads</div>
          <div className="stat-value">{data.total_leads}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Conversion Rate</div>
          <div className="stat-value">{data.conversion_rate.toFixed(1)}%</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Page Views</div>
          <div className="stat-value">{data.page_views}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Bounce Rate</div>
          <div className="stat-value">{data.bounce_rate.toFixed(1)}%</div>
        </div>
        
        {data.avg_session_duration && (
          <div className="stat-card">
            <div className="stat-label">Avg Session Duration</div>
            <div className="stat-value">{Math.floor(data.avg_session_duration / 60)}m {data.avg_session_duration % 60}s</div>
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Top Lead Sources</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Source</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {data.top_sources.map((source, index) => (
              <tr key={index}>
                <td>
                  <span className={`badge badge-${source.source}`}>
                    {source.source.replace('_', ' ')}
                  </span>
                </td>
                <td>{source.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}