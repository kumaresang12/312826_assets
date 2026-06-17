import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
}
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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="card-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-label">Total Customers</div>
          <div className="stat-value">{stats.total_customers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=submitted')}>
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value">{stats.pending_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loans?status=active')}>
          <div className="stat-label">Active Loans</div>
          <div className="stat-value">{stats.active_loans}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/repayments?status=overdue')}>
          <div className="stat-label">Overdue Repayments</div>
          <div className="stat-value">{stats.overdue_repayments}</div>
        </div>
      </div>
      <div className="card-grid">
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Outstanding Amount</div>
          <div className="stat-value">{formatCurrency(stats.total_outstanding_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Applications by Type</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="pill pill-personal" style={{ marginBottom: '0.5rem' }}>Personal</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.applications_by_type.personal}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div className="pill pill-home" style={{ marginBottom: '0.5rem' }}>Home</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.applications_by_type.home}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div className="pill pill-auto" style={{ marginBottom: '0.5rem' }}>Auto</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.applications_by_type.auto}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div className="pill pill-sme" style={{ marginBottom: '0.5rem' }}>SME</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.applications_by_type.sme}</div>
          </div>
        </div>
      </div>
    </div>
  );
}