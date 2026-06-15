import { useState, useEffect } from 'react';
import { list_complaints, create_complaint, update_complaint, delete_complaint, analyze_complaint } from '../api-client';
import type { ComplaintResponse, ComplaintCreate, ComplaintUpdate, ComplaintListParams } from '../types';
import { COMPLAINT_STATUS_OPTIONS, PRIORITY_OPTIONS, CHANNEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<ComplaintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComplaintListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComplaintResponse | null>(null);
  const [form, setForm] = useState<ComplaintCreate>({ customer_id: '', channel: 'email', subject: '', description: '' });
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_complaints(filters);
      setComplaints(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try {
      await create_complaint(form);
      setShowModal(false);
      setForm({ customer_id: '', channel: 'email', subject: '', description: '' });
      setToast('Complaint created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: ComplaintUpdate = { subject: form.subject, description: form.description };
      await update_complaint(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Complaint updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this complaint?')) return;
    try {
      await delete_complaint(id);
      setToast('Complaint deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAnalyze = async (id: string) => {
    setAnalyzing(id);
    try {
      await analyze_complaint(id);
      setToast('Analysis initiated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setAnalyzing(null); }
  };
  const getStatusBadge = (status: string) => {
    const c: Record<string, string> = { new: 'badge-blue', in_progress: 'badge-yellow', pending_approval: 'badge-purple', resolved: 'badge-green', escalated: 'badge-red', closed: 'badge-gray' };
    return <span className={`badge ${c[status] || 'badge-gray'}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const getPriorityBadge = (priority: string) => {
    const c: Record<string, string> = { low: 'badge-gray', medium: 'badge-blue', high: 'badge-yellow', critical: 'badge-red' };
    return <span className={`badge ${c[priority] || 'badge-gray'}`}>{priority}</span>;
  };
  const columns: Column<ComplaintResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'subject', header: 'Subject', render: (v) => <span className="text-truncate">{String(v)}</span> },
    { key: 'channel', header: 'Channel', render: (v) => <span className="badge badge-cyan">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusBadge(String(v)) },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityBadge(String(v)) },
    { key: 'sentiment_score', header: 'Sentiment', render: (v) => v !== null ? (Number(v) > 0 ? '😊' : Number(v) < 0 ? '😞' : '😐') : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); handleAnalyze(row.id); }} disabled={analyzing === row.id}>{analyzing === row.id ? '...' : '🔍'}</button>
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); setEditItem(row); setForm({ customer_id: row.customer_id, channel: row.channel, subject: row.subject, description: row.description }); setShowModal(true); }}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Complaints</h1><p className="page-subtitle">{total} complaints</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ customer_id: '', channel: 'email', subject: '', description: '' }); setShowModal(true); }}>+ New Complaint</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Ticket # or subject" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as ComplaintListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPLAINT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters({ ...filters, priority: e.target.value as ComplaintListParams['priority'] || undefined, page: 1 })}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Channel</label>
          <select className="filter-select" value={filters.channel || ''} onChange={(e) => setFilters({ ...filters, channel: e.target.value as ComplaintListParams['channel'] || undefined, page: 1 })}>
            <option value="">All</option>
            {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : error ? <div className="card" style={{ color: 'var(--accent-danger)' }}>Error: {error}</div> : (
        <>
          <DataTable data={complaints} columns={columns} keyField="id" />
          <div className="pagination">
            <div className="pagination-info">Showing {complaints.length} of {total}</div>
            <div className="pagination-buttons">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Complaint' : 'New Complaint'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Customer ID</label><input className="form-input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Channel</label><select className="form-select" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as ComplaintCreate['channel'] })}>{CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Subject</label><input className="form-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}