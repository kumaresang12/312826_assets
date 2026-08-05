import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_pending_approvals, approve_request, reject_request } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RequestResponse, PendingApprovalsParams, ApprovalDecisionRequest, Category, Urgency } from '../types';
import { CATEGORY_OPTIONS, URGENCY_OPTIONS } from '../types';

const urgencyPill = (u: Urgency) => {
  const m: Record<Urgency, string> = { LOW: 'pill-gray', MEDIUM: 'pill-yellow', HIGH: 'pill-orange', CRITICAL: 'pill-red' };
  return <span className={`pill ${m[u]}`}>{u}</span>;
};
const categoryPill = (c: Category) => {
  const m: Record<Category, string> = { PRODUCTIVITY: 'pill-blue', DEVELOPMENT: 'pill-purple', SECURITY: 'pill-red', DESIGN: 'pill-pink', COMMUNICATION: 'pill-teal', OTHER: 'pill-gray' };
  return <span className={`pill ${m[c]}`}>{c}</span>;
};

export default function PendingPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PendingApprovalsParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState<{ type: 'approve' | 'reject'; id: string } | null>(null);
  const [form, setForm] = useState<ApprovalDecisionRequest>({ comments: '' });
  const [saving, setSaving] = useState(false);

  const loadRequests = async (p: PendingApprovalsParams) => {
    setLoading(true);
    try {
      const res = await list_pending_approvals({ ...p, page });
      setRequests(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRequests(filters); }, [filters, page]);

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalOpen) return;
    setSaving(true);
    try {
      if (modalOpen.type === 'approve') {
        await approve_request(modalOpen.id, form);
        setToast('Request approved');
      } else {
        await reject_request(modalOpen.id, form);
        setToast('Request rejected');
      }
      setModalOpen(null);
      setForm({ comments: '' });
      loadRequests(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<RequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'software_name', header: 'Software' },
    { key: 'requester_name', header: 'Requester' },
    { key: 'category', header: 'Category', render: (_, row) => categoryPill(row.category) },
    { key: 'estimated_cost', header: 'Cost', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'urgency', header: 'Urgency', render: (_, row) => urgencyPill(row.urgency) },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-success btn-sm" onClick={() => { setModalOpen({ type: 'approve', id: row.id }); setForm({ comments: '' }); }}>Approve</button>
        <button className="btn btn-danger btn-sm" onClick={() => { setModalOpen({ type: 'reject', id: row.id }); setForm({ comments: '' }); }}>Reject</button>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/requests/${row.id}`)}>View</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Pending Approvals</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label>Category</label>
              <select value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value as Category || undefined })}>
                <option value="">All</option>
                {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>Urgency</label>
              <select value={filters.urgency || ''} onChange={e => setFilters({ ...filters, urgency: e.target.value as Urgency || undefined })}>
                <option value="">All</option>
                {URGENCY_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>From</label>
              <input type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
            </div>
            <div className="filter-group">
              <label>To</label>
              <input type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
            </div>
          </div>
          <DataTable data={requests} columns={columns} loading={loading} emptyMessage="No pending approvals." />
          <div className="pagination">
            <div className="pagination-info">Showing {requests.length} of {total} requests</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{modalOpen.type === 'approve' ? 'Approve Request' : 'Reject Request'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(null)}>&times;</button>
            </div>
            <form onSubmit={handleDecision}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Comments {modalOpen.type === 'reject' ? '*' : '(optional)'}</label>
                  <textarea className="form-textarea" value={form.comments || ''} onChange={e => setForm({ comments: e.target.value })} required={modalOpen.type === 'reject'} placeholder="Add your comments..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(null)}>Cancel</button>
                <button type="submit" className={`btn ${modalOpen.type === 'approve' ? 'btn-success' : 'btn-danger'}`} disabled={saving}>
                  {saving ? 'Processing...' : (modalOpen.type === 'approve' ? 'Approve' : 'Reject')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}