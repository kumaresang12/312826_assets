import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_applications } from '../api-client';
import type { DashboardStats, ApplicationResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

function formatCurrency(val: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString();
}

function getStatusPillClass(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', UNDER_REVIEW: 'pill-yellow',
    APPROVED: 'pill-green', REJECTED: 'pill-red', FUNDED: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pending, setPending] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, appsData] = await Promise.all([
          get_dashboard_stats(),
          list_applications({ status: 'SUBMITTED', page_size: 5 })
        ]);
        setStats(statsData);
        setPending(appsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{v}</span> },
    { key: 'submitted_at', header: 'Submitted', render: (v) => formatDate(v as string | null) }
  ];

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{stats.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/applications?status=SUBMITTED')}>
          <div className="stat-value">{stats.pending_review}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/applications?status=APPROVED')}>
          <div className="stat-value">{stats.approved_this_month}</div>
          <div className="stat-label">Approved This Month</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/applications?status=REJECTED')}>
          <div className="stat-value">{stats.rejected_this_month}</div>
          <div className="stat-label">Rejected This Month</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{formatCurrency(stats.total_loan_amount_approved)}</div>
          <div className="stat-label">Total Approved Amount</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{formatCurrency(stats.average_loan_amount)}</div>
          <div className="stat-label">Avg Loan Amount</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats.average_processing_days.toFixed(1)}</div>
          <div className="stat-label">Avg Processing Days</div>
        </div>
      </div>
      <div className="card" style={{ padding: '20px' }}>
        <h2 style={{ marginBottom: '16px' }}>Pending Review</h2>
        <DataTable
          data={pending}
          columns={columns}
          onRowClick={(row) => navigate(`/applications/${row.id}`)}
          emptyMessage="No applications pending review"
        />
      </div>
    </div>
  );
}