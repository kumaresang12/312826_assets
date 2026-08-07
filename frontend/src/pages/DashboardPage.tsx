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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/vendors')}>
          <div className="stat-value">{stats.total_vendors}</div>
          <div className="stat-label">Total Vendors</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/vendors?status=SUBMITTED')}>
          <div className="stat-value">{stats.vendors_pending_review}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/vendors?status=APPROVED')}>
          <div className="stat-value">{stats.vendors_approved}</div>
          <div className="stat-label">Approved</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/vendors?status=REJECTED')}>
          <div className="stat-value">{stats.vendors_rejected}</div>
          <div className="stat-label">Rejected</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?status=PENDING')}>
          <div className="stat-value">{stats.documents_pending}</div>
          <div className="stat-label">Documents Pending</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents')}>
          <div className="stat-value">{stats.documents_expiring_soon}</div>
          <div className="stat-label">Expiring Soon</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/approvals?status=PENDING')}>
          <div className="stat-value">{stats.approvals_pending}</div>
          <div className="stat-label">Pending Approvals</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avg_approval_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Approval Time</div>
        </div>
      </div>
    </div>
  );
}