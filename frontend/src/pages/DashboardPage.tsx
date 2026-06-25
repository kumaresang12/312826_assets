import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Customers</h2>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/customers?status=active')}>
          <div className="stat-label">Active Customers</div>
          <div className="stat-value success">{stats.active_customers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/customers?status=pending')}>
          <div className="stat-label">Pending Customers</div>
          <div className="stat-value warning">{stats.pending_customers}</div>
        </div>
      </div>
      <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Billing</h2>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/billing')}>
          <div className="stat-label">Total Invoices</div>
          <div className="stat-value">{stats.total_billing_records}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing?status=pending')}>
          <div className="stat-label">Pending Invoices</div>
          <div className="stat-value info">{stats.pending_invoices}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing?status=overdue')}>
          <div className="stat-label">Overdue Invoices</div>
          <div className="stat-value danger">{stats.overdue_invoices}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value success">{formatCurrency(stats.total_revenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Outstanding Balance</div>
          <div className="stat-value warning">{formatCurrency(stats.outstanding_balance)}</div>
        </div>
      </div>
      <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Claims</h2>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims')}>
          <div className="stat-label">Total Claims</div>
          <div className="stat-value">{stats.total_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=submitted')}>
          <div className="stat-label">Pending Claims</div>
          <div className="stat-value info">{stats.pending_claims}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=approved')}>
          <div className="stat-label">Approved Claims</div>
          <div className="stat-value success">{stats.approved_claims}</div>
        </div>
      </div>
    </div>
  );
}