import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_compliance_dashboard, get_analytics_dashboard } from '../api-client';
import type { ComplianceDashboardResponse, AnalyticsDashboardResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [complianceData, setComplianceData] = useState<ComplianceDashboardResponse | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [compliance, analytics] = await Promise.all([
        get_compliance_dashboard(),
        get_analytics_dashboard()
      ]);
      setComplianceData(compliance);
      setAnalyticsData(analytics);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const getComplianceScoreClass = (score: number) => {
    if (score >= 81) return 'good';
    if (score >= 61) return 'warning';
    return 'poor';
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">Error loading dashboard: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">GST compliance overview and key metrics</p>
          </div>
          <button 
            className="btn btn-secondary" 
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {complianceData && (
        <>
          <div className="stats-grid">
            <div 
              className="stat-card" 
              onClick={() => navigate('/gst-returns?status=overdue')}
            >
              <div className="stat-label">Compliance Score</div>
              <div className={`stat-value compliance-score ${getComplianceScoreClass(complianceData.compliance_score)}`}>
                {complianceData.compliance_score}%
              </div>
            </div>
            
            <div 
              className="stat-card"
              onClick={() => navigate('/gst-returns?status=draft')}
            >
              <div className="stat-label">Pending Returns</div>
              <div className="stat-value">{complianceData.pending_returns}</div>
            </div>
            
            <div 
              className="stat-card"
              onClick={() => navigate('/gst-returns?status=overdue')}
            >
              <div className="stat-label">Overdue Returns</div>
              <div className="stat-value" style={{ color: 'var(--red-500)' }}>
                {complianceData.overdue_returns}
              </div>
            </div>
            
            <div 
              className="stat-card"
              onClick={() => navigate('/transactions')}
            >
              <div className="stat-label">Total Tax Liability</div>
              <div className="stat-value currency">
                {formatCurrency(complianceData.total_tax_liability)}
              </div>
            </div>
          </div>

          {complianceData.upcoming_deadlines.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Upcoming Deadlines</h3>
              </div>
              <div className="card-body">
                <div className="deadlines-list">
                  {complianceData.upcoming_deadlines.map((deadline, index) => (
                    <div key={index} className={`deadline-item ${deadline.status}`}>
                      <div className="deadline-type">{deadline.return_type}</div>
                      <div className="deadline-date">
                        Due: {new Date(deadline.due_date).toLocaleDateString('en-GB')} 
                        ({deadline.days_remaining} days remaining)
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {analyticsData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Revenue Overview</h3>
            </div>
            <div className="card-body">
              <div style={{ marginBottom: '1rem' }}>
                <div className="stat-label">Total Revenue</div>
                <div className="stat-value currency" style={{ fontSize: '1.5rem' }}>
                  {formatCurrency(analyticsData.total_revenue)}
                </div>
              </div>
              <div>
                <div className="stat-label">Total Tax Collected</div>
                <div className="stat-value currency" style={{ fontSize: '1.5rem' }}>
                  {formatCurrency(analyticsData.total_tax_collected)}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Top Customers</h3>
            </div>
            <div className="card-body">
              {analyticsData.top_customers.map((customer, index) => (
                <div key={index} style={{ marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--gray-200)' }}>
                  <div style={{ fontWeight: '500', fontSize: '0.875rem' }}>
                    {customer.customer_name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>
                    {formatCurrency(customer.total_amount)} • {customer.transaction_count} transactions
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">GST Rate Breakdown</h3>
            </div>
            <div className="card-body">
              {analyticsData.gst_rate_breakdown.map((item, index) => (
                <div key={index} style={{ marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{item.gst_rate}% GST</span>
                  <span className="currency">{formatCurrency(item.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}