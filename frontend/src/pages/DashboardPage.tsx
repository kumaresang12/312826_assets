import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';

function DashboardPage() {
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const result = await get_dashboard_summary();
      setData(result);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const handleRefresh = () => {
    loadData();
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Cloud cost optimization overview</p>
        </div>
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Cloud cost optimization overview</p>
        </div>
        <div className="card">
          <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
          <button onClick={handleRefresh} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Cloud cost optimization overview</p>
        <div className="page-actions">
          <button onClick={handleRefresh} className="btn btn-secondary">
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/cost-data')}>
          <div className="stat-value">{formatCurrency(data.total_spend)}</div>
          <div className="stat-label">Total Spend</div>
          <div className={`stat-change ${data.month_over_month_change >= 0 ? 'positive' : 'negative'}`}>
            {data.month_over_month_change >= 0 ? '+' : ''}{data.month_over_month_change.toFixed(1)}% MoM
          </div>
        </div>

        <div className="stat-card" onClick={() => navigate('/cost-data?provider=aws')}>
          <div className="stat-value">{formatCurrency(data.spend_by_provider.aws)}</div>
          <div className="stat-label">AWS Spend</div>
          <div className="badge badge-aws">AWS</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/cost-data?provider=azure')}>
          <div className="stat-value">{formatCurrency(data.spend_by_provider.azure)}</div>
          <div className="stat-label">Azure Spend</div>
          <div className="badge badge-azure">Azure</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/cost-data?provider=gcp')}>
          <div className="stat-value">{formatCurrency(data.spend_by_provider.gcp)}</div>
          <div className="stat-label">GCP Spend</div>
          <div className="badge badge-gcp">GCP</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/alerts?status=active')}>
          <div className="stat-value">{data.active_alerts}</div>
          <div className="stat-label">Active Alerts</div>
          {data.active_alerts > 0 && <div className="badge badge-error">Action Required</div>}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
        <div className="card">
          <h3 style={{ marginBottom: 'var(--spacing-md)' }}>Top Spending Accounts</h3>
          {data.top_spending_accounts.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No data available</p>
          ) : (
            <div>
              {data.top_spending_accounts.map((account, index) => (
                <div key={index} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: 'var(--spacing-sm) 0',
                  borderBottom: index < data.top_spending_accounts.length - 1 ? '1px solid var(--border-color)' : 'none'
                }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{account.account_name}</div>
                    <div className={`badge badge-${account.provider}`}>
                      {account.provider.toUpperCase()}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600 }}>{formatCurrency(account.cost)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 'var(--spacing-md)' }}>Monthly Trend</h3>
          {data.monthly_trend.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No data available</p>
          ) : (
            <div>
              {data.monthly_trend.slice(-6).map((trend, index) => (
                <div key={index} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: 'var(--spacing-sm) 0',
                  borderBottom: index < Math.min(data.monthly_trend.length, 6) - 1 ? '1px solid var(--border-color)' : 'none'
                }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>
                      {new Date(trend.month).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600 }}>{formatCurrency(trend.total_cost)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;