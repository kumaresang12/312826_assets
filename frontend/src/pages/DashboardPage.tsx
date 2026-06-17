import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_claims } from '../api-client';
import type { DashboardStatsResponse, ClaimResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const statusPill = (s: string) => {
  const map: Record<string, string> = { submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
};
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentClaims, setRecentClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, claimsData] = await Promise.all([
          get_dashboard_stats(),
          list_claims({ page_size: 5, sort_by: 'created_at', order: 'desc' })
        ]);
        setStats(statsData);
        setRecentClaims(claimsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">{error}</p></div>;
  if (!stats) return null;
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type', render: v => <span className={`pill pill-${v === 'health' ? 'teal' : v === 'property' ? 'indigo' : v === 'auto' ? 'amber' : 'pink'}`}>{String(v)}</span> },
    { key: 'claim_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-label">Total Claims</div><div className="stat-value accent">{stats.total_claims}</div></div>
        <div className="stat-card"><div className="stat-label">Submitted</div><div className="stat-value">{stats.claims_submitted}</div></div>
        <div className="stat-card"><div className="stat-label">Under Review</div><div className="stat-value warning">{stats.claims_under_review}</div></div>
        <div className="stat-card"><div className="stat-label">Approved</div><div className="stat-value success">{stats.claims_approved}</div></div>
        <div className="stat-card"><div className="stat-label">Denied</div><div className="stat-value danger">{stats.claims_denied}</div></div>
        <div className="stat-card"><div className="stat-label">Paid</div><div className="stat-value">{stats.claims_paid}</div></div>
        <div className="stat-card"><div className="stat-label">Overdue Claims</div><div className="stat-value danger">{stats.overdue_claims}</div></div>
        <div className="stat-card"><div className="stat-label">Total Policies</div><div className="stat-value">{stats.total_policies}</div></div>
        <div className="stat-card"><div className="stat-label">Active Policies</div><div className="stat-value success">{stats.active_policies}</div></div>
        <div className="stat-card"><div className="stat-label">Pending Payments</div><div className="stat-value warning">{formatCurrency(stats.total_payments_pending)}</div></div>
        <div className="stat-card"><div className="stat-label">Completed Payments</div><div className="stat-value success">{formatCurrency(stats.total_payments_completed)}</div></div>
      </div>
      <div className="card">
        <div className="card-header">Recent Claims</div>
        <DataTable<ClaimResponse> data={recentClaims} columns={columns} onRowClick={c => navigate(`/claims/${c.id}`)} emptyMessage="No recent claims" />
      </div>
    </div>
  );
}