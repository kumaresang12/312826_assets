import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_analytics_dashboard } from '../api-client';
import { AnalyticsResponse } from '../types';

function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsResponse>({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_analytics_dashboard();
      setAnalytics(response);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number | undefined) => {
    if (num === undefined) return 'N/A';
    return num.toLocaleString();
  };

  const formatCurrency = (num: number | undefined) => {
    if (num === undefined) return 'N/A';
    return `₹${num.toLocaleString()}`;
  };

  const formatPercentage = (num: number | undefined) => {
    if (num === undefined) return 'N/A';
    return `${num.toFixed(1)}%`;
  };

  const formatTime = (num: number | undefined) => {
    if (num === undefined) return 'N/A';
    return `${num.toFixed(1)} min`;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <button className="btn btn-secondary">
            🔄 Refresh
          </button>
        </div>
        <div className="dashboard-stats">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="stat-card">
              <div style={{ width: '60px', height: '32px', background: '#f3f4f6', borderRadius: '4px', marginBottom: '8px' }} />
              <div style={{ width: '120px', height: '16px', background: '#f3f4f6', borderRadius: '4px' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={() => loadData()}>
          🔄 Refresh
        </button>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card" onClick={() => navigate('/orders')}>
          <div className="stat-value">{formatNumber(analytics.total_orders)}</div>
          <div className="stat-label">Total Orders</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/orders?status=delivered')}>
          <div className="stat-value">{formatCurrency(analytics.total_revenue)}</div>
          <div className="stat-label">Total Revenue</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/restaurants')}>
          <div className="stat-value">{formatNumber(analytics.active_restaurants)}</div>
          <div className="stat-label">Active Restaurants</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/delivery-partners?status=available')}>
          <div className="stat-value">{formatNumber(analytics.active_delivery_partners)}</div>
          <div className="stat-label">Active Partners</div>
        </div>
      </div>

      <div className="data-card">
        <div className="card-header">
          <h3 className="card-title">Key Metrics</h3>
        </div>
        <div className="modal-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Average Delivery Time</div>
              <div className="detail-field-value">{formatTime(analytics.average_delivery_time)}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Order Completion Rate</div>
              <div className="detail-field-value">{formatPercentage(analytics.order_completion_rate)}</div>
            </div>
          </div>
        </div>
      </div>

      {analytics.top_cuisines && analytics.top_cuisines.length > 0 && (
        <div className="data-card">
          <div className="card-header">
            <h3 className="card-title">Top Cuisines</h3>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cuisine</th>
                  <th>Orders</th>
                </tr>
              </thead>
              <tbody>
                {analytics.top_cuisines.map((cuisine, index) => (
                  <tr key={index}>
                    <td>{cuisine.cuisine?.replace('_', ' ') || 'Unknown'}</td>
                    <td>{formatNumber(cuisine.order_count || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default DashboardPage;