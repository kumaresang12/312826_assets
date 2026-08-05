import { useEffect, useState } from 'react';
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
  if (error) return <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>;
  if (!stats) return null;
  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleString();
  };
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
        <div className="stat-card warning" onClick={() => navigate('/vendors?status=PENDING_REVIEW')}>
          <div className="stat-value">{stats.vendors_pending_review}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/approvals?status=PENDING')}>
          <div className="stat-value">{stats.vendors_pending_approval}</div>
          <div className="stat-label">Pending Approval</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/vendors?status=APPROVED')}>
          <div className="stat-value">{stats.vendors_approved}</div>
          <div className="stat-label">Approved Vendors</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/vendors?status=REJECTED')}>
          <div className="stat-value">{stats.vendors_rejected}</div>
          <div className="stat-label">Rejected Vendors</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/approvals?status=PENDING')}>
          <div className="stat-value">{stats.approvals_overdue}</div>
          <div className="stat-label">Overdue Approvals</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/vendors')}>
          <div className="stat-value">{stats.documents_pending_verification}</div>
          <div className="stat-label">Docs Pending Verification</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/vendors?risk_tier=HIGH')}>
          <div className="stat-value">{stats.high_risk_vendors}</div>
          <div className="stat-label">High Risk Vendors</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Activity</h2>
        </div>
        {stats.recent_activity.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No recent activity</div>
          </div>
        ) : (
          <div className="activity-list">
            {stats.recent_activity.map((item, idx) => (
              <div key={idx} className="activity-item" onClick={() => navigate('/audit-logs')}>
                <div className="activity-icon">{item.action.charAt(0)}</div>
                <div className="activity-content">
                  <div className="activity-title">
                    <strong>{item.actor_name}</strong> {item.action.toLowerCase()}d <strong>{item.entity_name}</strong>
                  </div>
                  <div className="activity-time">{formatTime(item.timestamp)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}