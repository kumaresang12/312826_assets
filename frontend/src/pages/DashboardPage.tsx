import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, ProcurementRequestResponse, ApprovalResponse } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    draft: 'pill-gray', submitted: 'pill-blue', pending_approval: 'pill-yellow',
    approved: 'pill-green', rejected: 'pill-red', cancelled: 'pill-gray',
    pending: 'pill-yellow'
  };
  return map[status] || 'pill-gray';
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
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/requests')}>
          <div className="stat-label">Total Requests</div>
          <div className="stat-value">{stats.total_requests}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/approvals?status=pending')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{stats.pending_approvals}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/purchase-orders?status=sent')}>
          <div className="stat-label">Active POs</div>
          <div className="stat-value">{stats.active_purchase_orders}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Spend This Month</div>
          <div className="stat-value">{formatCurrency(stats.total_spend_mtd)}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Recent Requests</div>
          <div className="card-body">
            {stats.recent_requests.length === 0 ? (
              <div className="empty-state">No recent requests</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Request #</th><th>Title</th><th>Status</th><th>Amount</th></tr>
                </thead>
                <tbody>
                  {stats.recent_requests.slice(0, 5).map((r: ProcurementRequestResponse) => (
                    <tr key={r.id} onClick={() => navigate(`/requests/${r.id}`)} style={{ cursor: 'pointer' }}>
                      <td>{r.request_number}</td>
                      <td>{r.title}</td>
                      <td><span className={`pill ${getStatusPill(r.status)}`}>{r.status}</span></td>
                      <td>{formatCurrency(r.estimated_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Overdue Approvals</div>
          <div className="card-body">
            {stats.overdue_approvals.length === 0 ? (
              <div className="empty-state">No overdue approvals</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr><th>Request #</th><th>Title</th><th>Due Date</th></tr>
                </thead>
                <tbody>
                  {stats.overdue_approvals.slice(0, 5).map((a: ApprovalResponse) => (
                    <tr key={a.id} onClick={() => navigate(`/approvals/${a.id}`)} style={{ cursor: 'pointer' }}>
                      <td>{a.request_number}</td>
                      <td>{a.request_title}</td>
                      <td>{formatDate(a.due_date)}<span className="overdue-badge">OVERDUE</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}