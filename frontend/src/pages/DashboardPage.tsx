import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const data = await get_dashboard_stats();
        setStats(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="stats-grid">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="stat-number">...</div>
              <div className="stat-label">Loading...</div>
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
            <p style={{ color: 'var(--danger-color)' }}>Error loading dashboard: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-number">{stats.total_customers.toLocaleString()}</div>
          <div className="stat-label">Total Customers</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/applications?status=submitted,under_review')}>
          <div className="stat-number">{stats.pending_applications.toLocaleString()}</div>
          <div className="stat-label">Pending Applications</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/loans?status=active')}>
          <div className="stat-number">{stats.active_loans.toLocaleString()}</div>
          <div className="stat-label">Active Loans</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-number">{formatCurrency(stats.total_disbursed)}</div>
          <div className="stat-label">Total Disbursed</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/loans')}>
          <div className="stat-number">{stats.overdue_payments.toLocaleString()}</div>
          <div className="stat-label">Overdue Payments</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-number">{formatPercentage(stats.collection_rate)}</div>
          <div className="stat-label">Collection Rate</div>
        </div>
      </div>
    </div>
  );
}