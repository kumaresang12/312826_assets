import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_approvals } from '../api-client';
import { APPROVAL_STATUS_OPTIONS, APPROVAL_TYPE_OPTIONS } from '../types';
import type { ApprovalResponse, ApprovalListParams, ApprovalStatus, ApprovalType, PurposeCategory } from '../types';
export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ApprovalResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as ApprovalStatus | null;
  const [filters, setFilters] = useState<ApprovalListParams>({
    status: initialStatus || undefined,
    page: 1,
    page_size: 20
  });
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_approvals(filters);
        setItems(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const getStatusPill = (status: ApprovalStatus) => {
    const colors: Record<ApprovalStatus, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const getPurposePill = (pc: PurposeCategory) => {
    const colors: Record<PurposeCategory, string> = {
      client_meeting: 'pill-blue', conference: 'pill-purple', training: 'pill-teal',
      site_visit: 'pill-indigo', other: 'pill-gray'
    };
    return <span className={`pill ${colors[pc]}`}>{pc.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<ApprovalResponse>[] = [
    { key: 'request_id', header: 'Request ID' },
    { key: 'requester_name', header: 'Requester' },
    { key: 'department', header: 'Department' },
    { key: 'purpose_category', header: 'Purpose', render: (v) => getPurposePill(v as PurposeCategory) },
    { key: 'estimated_cost', header: 'Est. Cost', render: (v) => v ? `$${Number(v).toLocaleString()}` : '-' },
    { key: 'approval_type', header: 'Type', render: (v) => <span className="pill pill-gray">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApprovalStatus) },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? String(v) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); navigate(`/approvals/${row.id}`); }}>Review</button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value || undefined) as ApprovalStatus | undefined, page: 1 }))}>
            <option value="">All</option>
            {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select value={filters.approval_type || ''} onChange={e => setFilters(f => ({ ...f, approval_type: (e.target.value || undefined) as ApprovalType | undefined, page: 1 }))}>
            <option value="">All</option>
            {APPROVAL_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No pending approvals</div>
          <p>All caught up!</p>
        </div>
      ) : (
        <>
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/approvals/${row.id}`)} keyField="id" />
          <div className="pagination">
            <div className="pagination-info">Showing {items.length} of {total} approvals</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}