import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications } from '../api-client';
import type { ApplicationResponse, ApplicationListParams, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN');
}
function getStatusPill(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    draft: 'pill-gray', submitted: 'pill-blue', document_verification: 'pill-yellow',
    credit_check: 'pill-yellow', underwriting: 'pill-yellow', approved: 'pill-green',
    rejected: 'pill-red', withdrawn: 'pill-gray'
  };
  return map[status] || 'pill-gray';
}
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({ page: 1, page_size: 20 });
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await list_applications(filters);
        setData(res.items);
        setTotal(res.total);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const columns: Column<ApplicationResponse>[] = [
    { key: 'reference_number', header: 'Reference Number' },
    { key: 'full_name', header: 'Full Name' },
    { key: 'requested_amount', header: 'Requested Amount', render: v => formatCurrency(v as number) },
    { key: 'tenure_months', header: 'Tenure', render: v => `${v} months` },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as ApplicationStatus)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'submitted_at', header: 'Submitted Date', render: v => formatDate(v as string | null) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); navigate(`/applications/${row.id}`); }}>View</button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Applications</h1>
        <button className="btn btn-primary" onClick={() => navigate('/applications/new')}>New Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApplicationStatus || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-text">{error}</div> : (
          <>
            <DataTable data={data} columns={columns} onRowClick={row => navigate(`/applications/${row.id}`)} emptyMessage="No applications yet. Start by creating a new application." />
            {total > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {data.length} of {total} applications</span>
                <div className="pagination-buttons">
                  <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                  <button className="btn btn-sm btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}