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
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!stats) return null;
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value primary">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=under_review')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value warning">{stats.pending_review}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=approved')}>
          <div className="stat-label">Approved This Month</div>
          <div className="stat-value success">{stats.approved_this_month}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=declined')}>
          <div className="stat-label">Declined This Month</div>
          <div className="stat-value danger">{stats.declined_this_month}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approval Rate</div>
          <div className="stat-value success">{(stats.approval_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Processing Days</div>
          <div className="stat-value">{stats.average_processing_days.toFixed(1)}</div>
        </div>
      </div>
    </div>
  );
}