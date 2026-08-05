import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_requests, create_request } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RequestResponse, RequestListParams, CreateRequestRequest, Status, Category, Urgency } from '../types';
import { STATUS_OPTIONS, CATEGORY_OPTIONS, URGENCY_OPTIONS } from '../types';

const statusPill = (s: Status) => {
  const m: Record<Status, string> = { SUBMITTED: 'pill-gray', PENDING_L1: 'pill-blue', PENDING_L2: 'pill-indigo', APPROVED: 'pill-green', REJECTED: 'pill-red', CANCELLED: 'pill-slate' };
  return <span className={`pill ${m[s]}`}>{s}</span>;
};
const urgencyPill = (u: Urgency) => {
  const m: Record<Urgency, string> = { LOW: 'pill-gray', MEDIUM: 'pill-yellow', HIGH: 'pill-orange', CRITICAL: 'pill-red' };
  return <span className={`pill ${m[u]}`}>{u}</span>;
};
const categoryPill = (c: Category) => {
  const m: Record<Category, string> = { PRODUCTIVITY: 'pill-blue', DEVELOPMENT: 'pill-purple', SECURITY: 'pill-red', DESIGN: 'pill-pink', COMMUNICATION: 'pill-teal', OTHER: 'pill-gray' };
  return <span className={`pill ${m[c]}`}>{c}</span>;
};

export default function RequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<RequestListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateRequestRequest>({ software_name: '', category: 'PRODUCTIVITY', business_justification: '', estimated_cost: 0, urgency: 'MEDIUM' });
  const [saving, setSaving] = useState(false);

  const loadRequests = async (p: RequestListParams) => {
    setLoading(true);
    try {
      const res = await list_requests({ ...p, page });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_request(form);
      setToast('Request submitted successfully');
      setModalOpen(false);
      setForm({ software_name: '', category: 'PRODUCTIVITY', business_justification: '', estimated_cost: 0, urgency: 'MEDIUM' });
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
    { key: 'category', header: 'Category', render: (_, row) => categoryPill(row.category) },
    { key: 'estimated_cost', header: 'Cost', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'urgency', header: 'Urgency', render: (_, row) => urgencyPill(row.urgency) },
    { key: 'status', header: 'Status', render: (_, row) => statusPill(row.status) },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/requests/${row.id}`)}>View</button>
    )},
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Requests</h2>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ New Request</button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label>Search</label>
              <input type="text" placeholder="ID or software name" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as Status || undefined })}>
                <option value="">All</option>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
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
          <DataTable data={requests} columns={columns} loading={loading} emptyMessage="No requests found." />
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
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Software Request</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Software Name *</label>
                  <input className="form-input" value={form.software_name} onChange={e => setForm({ ...form, software_name: e.target.value })} required minLength={2} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })}>
                      {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Urgency *</label>
                    <select className="form-select" value={form.urgency} onChange={e => setForm({ ...form, urgency: e.target.value as Urgency })}>
                      {URGENCY_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Cost ($) *</label>
                  <input type="number" className="form-input" value={form.estimated_cost} onChange={e => setForm({ ...form, estimated_cost: Number(e.target.value) })} required min={0} max={999999.99} step={0.01} />
                </div>
                <div className="form-group">
                  <label className="form-label">Business Justification *</label>
                  <textarea className="form-textarea" value={form.business_justification} onChange={e => setForm({ ...form, business_justification: e.target.value })} required minLength={20} placeholder="Explain why this software is needed (min 20 characters)..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Submitting...' : 'Submit Request'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}