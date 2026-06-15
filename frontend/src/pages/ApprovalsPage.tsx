import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_approvals } from '../api-client';
import type { ApprovalResponse, ApprovalListParams, ApprovalStatus, ApprovalLevel } from '../types';
import { APPROVAL_STATUS_OPTIONS, APPROVAL_LEVEL_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const getStatusPill = (status: ApprovalStatus) => {
  const colors: Record<ApprovalStatus, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', escalated: 'pill-orange', appealed: 'pill-blue' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
};
export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ApprovalListParams>({ status: searchParams.get('status') as ApprovalStatus || undefined });
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_approvals({ ...filters, page, page_size: 20 });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<ApprovalResponse>[] = [
    { key: 'application_id', header: 'Application', render: v => String(v).slice(0, 8) + '...' },
    { key: 'approval_level', header: 'Level', render: v => String(v).toUpperCase() },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as ApprovalStatus) },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'sla_deadline', header: 'SLA Deadline', render: v => formatDateTime(v as string) },
    { key: 'sla_breached', header: 'SLA', render: v => v ? <span className="badge badge-red">Breached</span> : <span className="pill pill-green">OK</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Approvals</h1><p className="page-subtitle">{total.toLocaleString()} approval requests</p></div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApprovalStatus || undefined })}>
            <option value="">All</option>
            {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Level</label>
          <select className="select" value={filters.approval_level || ''} onChange={e => setFilters({ ...filters, approval_level: e.target.value as ApprovalLevel || undefined })}>
            <option value="">All</option>
            {APPROVAL_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
        </div>
        <div className="checkbox-group">
          <input type="checkbox" className="checkbox" checked={filters.sla_breached === true} onChange={e => setFilters({ ...filters, sla_breached: e.target.checked || undefined })} />
          <label className="filter-label">SLA Breached</label>
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={() => { setFilters({}); setPage(1); }}>Reset</button>
        </div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={row => navigate(`/approvals/${row.id}`)} emptyMessage="No approvals found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}