import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_applications } from '../api-client';
import type { DashboardStats, ApplicationResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (v: number) => '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 });
const statusPillClass = (s: string) => {
  const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', documents_pending: 'pill-yellow', under_review: 'pill-orange', approved: 'pill-green', conditionally_approved: 'pill-teal', denied: 'pill-red', committee_review: 'pill-purple' };
  return map[s] || 'pill-gray';
};
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentApps, setRecentApps] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, appsData] = await Promise.all([
          get_dashboard_stats(),
          list_applications({ page_size: 5, order: 'desc' }),
        ]);
        setStats(statsData);
        setRecentApps(appsData.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="toast error">{error}</div>;
  if (!stats) return null;
  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'applicant_first_name', header: 'Applicant', render: (_, r) => `${r.applicant_first_name} ${r.applicant_last_name}` },
    { key: 'loan_amount', header: 'Loan Amount', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as string)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=under_review')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats.pending_review}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved This Month</div>
          <div className="stat-value">{stats.approved_this_month}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Denied This Month</div>
          <div className="stat-value">{stats.denied_this_month}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?validation_status=pending')}>
          <div className="stat-label">Documents Pending</div>
          <div className="stat-value">{stats.documents_pending_validation}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.tasks_overdue}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg DTI Ratio</div>
          <div className="stat-value">{stats.average_dti_ratio !== null ? `${stats.average_dti_ratio.toFixed(1)}%` : 'N/A'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Loan Value</div>
          <div className="stat-value">{formatCurrency(stats.total_loan_value_pending)}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Applications</div>
        <div className="card-body">
          <DataTable<ApplicationResponse>
            data={recentApps}
            columns={columns}
            onRowClick={(r) => navigate(`/applications/${r.id}`)}
          />
        </div>
      </div>
    </div>
  );
}