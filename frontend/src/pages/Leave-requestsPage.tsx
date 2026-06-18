import { useState, useEffect } from 'react';
import { list_leave_requests, list_employees, create_leave_request, update_leave_request, delete_leave_request, approve_leave_request, reject_leave_request, request_changes_leave_request } from '../api-client';
import type { LeaveRequestResponse, LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestListParams, EmployeeResponse, LeaveDecisionRequest } from '../types';
import { LEAVE_TYPE_OPTIONS, LEAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function LeaveRequestsPage() {
  const [items, setItems] = useState<LeaveRequestResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LeaveRequestListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<LeaveRequestResponse | null>(null);
  const [showDecision, setShowDecision] = useState<{ id: string; action: 'approve' | 'reject' | 'changes' } | null>(null);
  const [createForm, setCreateForm] = useState<LeaveRequestCreate>({ employee_id: '', leave_type: 'annual', start_date: '', end_date: '', reason: '' });
  const [editForm, setEditForm] = useState<LeaveRequestUpdate>({});
  const [decisionForm, setDecisionForm] = useState<LeaveDecisionRequest>({ reviewer_id: '', comment: null });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const loadData = async (p: LeaveRequestListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_leave_requests({ ...p, page: pg, page_size: 20 });
      setItems(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const res = await list_employees({ page_size: 100 });
      setEmployees(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadEmployees(); }, []);
  useEffect(() => { loadData(filters, 1); }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_leave_request(createForm);
      showToast('Leave request created', 'success');
      setShowCreate(false);
      setCreateForm({ employee_id: '', leave_type: 'annual', start_date: '', end_date: '', reason: '' });
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_leave_request(editItem.id, editForm);
      showToast('Leave request updated', 'success');
      setEditItem(null);
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this leave request?')) return;
    try {
      await delete_leave_request(id);
      showToast('Leave request cancelled', 'success');
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDecision = async () => {
    if (!showDecision) return;
    setSubmitting(true);
    try {
      if (showDecision.action === 'approve') {
        await approve_leave_request(showDecision.id, decisionForm);
        showToast('Leave request approved', 'success');
      } else if (showDecision.action === 'reject') {
        await reject_leave_request(showDecision.id, decisionForm);
        showToast('Leave request rejected', 'success');
      } else {
        await request_changes_leave_request(showDecision.id, decisionForm);
        showToast('Changes requested', 'success');
      }
      setShowDecision(null);
      setDecisionForm({ reviewer_id: '', comment: null });
      loadData(filters, page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (item: LeaveRequestResponse) => {
    setEditItem(item);
    setEditForm({ leave_type: item.leave_type, start_date: item.start_date, end_date: item.end_date, reason: item.reason });
  };

  const openDecision = (id: string, action: 'approve' | 'reject' | 'changes') => {
    setShowDecision({ id, action });
    const managers = employees.filter(e => e.role === 'manager' || e.role === 'admin');
    setDecisionForm({ reviewer_id: managers[0]?.id || '', comment: null });
  };

  const getStatusPill = (s: string) => {
    const map: Record<string, string> = { pending: 'warning', approved: 'success', rejected: 'danger', changes_requested: 'orange' };
    return <span className={`pill pill-${map[s] || 'gray'}`}>{s.replace('_', ' ')}</span>;
  };

  const getTypePill = (t: string) => {
    const map: Record<string, string> = { annual: 'info', sick: 'orange', personal: 'teal', unpaid: 'gray' };
    return <span className={`pill pill-${map[t] || 'gray'}`}>{t}</span>;
  };

  const columns: Column<LeaveRequestResponse>[] = [
    { key: 'employee_name', header: 'Employee Name' },
    { key: 'leave_type', header: 'Leave Type', render: (v) => getTypePill(String(v)) },
    { key: 'start_date', header: 'Start Date', render: (v) => formatDate(String(v)) },
    { key: 'end_date', header: 'End Date', render: (v) => formatDate(String(v)) },
    { key: 'total_days', header: 'Total Days' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Submitted On', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {(row.status === 'pending' || row.status === 'changes_requested') && (
          <>
            <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
          </>
        )}
        {row.status === 'pending' && (
          <>
            <button className="btn btn-sm btn-success" onClick={() => openDecision(row.id, 'approve')}>✓</button>
            <button className="btn btn-sm btn-danger" onClick={() => openDecision(row.id, 'reject')}>✗</button>
            <button className="btn btn-sm btn-warning" onClick={() => openDecision(row.id, 'changes')}>↻</button>
          </>
        )}
      </div>
    )}
  ];

  const managers = employees.filter(e => e.role === 'manager' || e.role === 'admin');

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Requests</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Request</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Employee</label>
          <select className="filter-select" value={filters.employee_id || ''} onChange={e => setFilters(f => ({ ...f, employee_id: e.target.value || undefined }))}>
            <option value="">All</option>
            {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined }))}>
            <option value="">All</option>
            {LEAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Leave Type</label>
          <select className="filter-select" value={filters.leave_type || ''} onChange={e => setFilters(f => ({ ...f, leave_type: e.target.value as typeof filters.leave_type || undefined }))}>
            <option value="">All</option>
            {LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined }))} />
        </div>
        <button className="btn btn-secondary" onClick={() => setFilters({})}>Clear</button>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} keyField="id" />}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => loadData(filters, page - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(Math.max(0, page - 3), Math.min(totalPages, page + 2)).map(p => (
              <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => loadData(filters, p)}>{p}</button>
            ))}
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => loadData(filters, page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Leave Request</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Employee</label><select className="form-select" value={createForm.employee_id} onChange={e => setCreateForm(f => ({ ...f, employee_id: e.target.value }))}><option value="">Select employee</option>{employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Leave Type</label><select className="form-select" value={createForm.leave_type} onChange={e => setCreateForm(f => ({ ...f, leave_type: e.target.value as typeof createForm.leave_type }))}>{LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Start Date</label><input className="form-input" type="date" value={createForm.start_date} onChange={e => setCreateForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">End Date</label><input className="form-input" type="date" value={createForm.end_date} onChange={e => setCreateForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Reason</label><textarea className="form-textarea" value={createForm.reason} onChange={e => setCreateForm(f => ({ ...f, reason: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Saving...' : 'Submit'}</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Leave Request</span><button className="modal-close" onClick={() => setEditItem(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Leave Type</label><select className="form-select" value={editForm.leave_type || ''} onChange={e => setEditForm(f => ({ ...f, leave_type: e.target.value as typeof editForm.leave_type }))}>{LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Start Date</label><input className="form-input" type="date" value={editForm.start_date || ''} onChange={e => setEditForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">End Date</label><input className="form-input" type="date" value={editForm.end_date || ''} onChange={e => setEditForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Reason</label><textarea className="form-textarea" value={editForm.reason || ''} onChange={e => setEditForm(f => ({ ...f, reason: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleEdit}>{submitting ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {showDecision && (
        <div className="modal-overlay" onClick={() => setShowDecision(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{showDecision.action === 'approve' ? 'Approve' : showDecision.action === 'reject' ? 'Reject' : 'Request Changes'}</span>
              <button className="modal-close" onClick={() => setShowDecision(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Reviewer</label><select className="form-select" value={decisionForm.reviewer_id} onChange={e => setDecisionForm(f => ({ ...f, reviewer_id: e.target.value }))}><option value="">Select reviewer</option>{managers.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Comment</label><textarea className="form-textarea" value={decisionForm.comment || ''} onChange={e => setDecisionForm(f => ({ ...f, comment: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDecision(null)}>Cancel</button>
              <button className={`btn ${showDecision.action === 'approve' ? 'btn-success' : showDecision.action === 'reject' ? 'btn-danger' : 'btn-warning'}`} disabled={submitting || !decisionForm.reviewer_id} onClick={handleDecision}>
                {submitting ? 'Processing...' : showDecision.action === 'approve' ? 'Approve' : showDecision.action === 'reject' ? 'Reject' : 'Request Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}