import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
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
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };
  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="stats-grid">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ width: '60%', marginBottom: '0.5rem' }}></div>
              <div className="loading-skeleton" style={{ width: '40%', height: '2rem' }}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats?.total_applications ?? 0}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/applications?status=under_review')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats?.pending_review ?? 0}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/applications?status=approved')}>
          <div className="stat-label">Approved This Month</div>
          <div className="stat-value">{stats?.approved_this_month ?? 0}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/applications?status=rejected')}>
          <div className="stat-label">Rejected This Month</div>
          <div className="stat-value">{stats?.rejected_this_month ?? 0}</div>
        </div>
        <div className="stat-card primary" onClick={() => navigate('/applications?status=disbursed')}>
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(stats?.total_disbursed_amount ?? 0)}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats?.total_customers ?? 0}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/applications')}>
          <div className="stat-label">Overdue EMIs</div>
          <div className="stat-value">{stats?.overdue_emis ?? 0}</div>
        </div>
      </div>
    </div>
  );
}