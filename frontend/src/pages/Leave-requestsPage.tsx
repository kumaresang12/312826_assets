import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_leave_requests, create_leave_request, update_leave_request, delete_leave_request, approve_leave_request, reject_leave_request, list_students } from '../api-client';
import type { LeaveRequestResponse, LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestListParams, StudentResponse, LeaveType, LeaveStatus } from '../types';
import { LEAVE_TYPE_OPTIONS, LEAVE_STATUS_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
const typePillClass: Record<string, string> = { sick: 'pill-red', personal: 'pill-blue', family_emergency: 'pill-orange', other: 'pill-gray' };
function LeaveRequestsPage() {
  const [data, setData] = useState<LeaveRequestResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LeaveRequestListParams>({ page: 1, page_size: 20 });
  const [studentId, setStudentId] = useState('');
  const [status, setStatus] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<LeaveRequestResponse | null>(null);
  const [rejectItem, setRejectItem] = useState<LeaveRequestResponse | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [form, setForm] = useState<LeaveRequestCreate>({ student_id: '', leave_type: 'sick', start_date: '', end_date: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const studentsRes = await list_students({ page_size: 100 });
        setStudents(studentsRes.items);
      } catch (e) { showToast((e as Error).message, 'error'); }
    };
    load();
  }, []);
  useEffect(() => {
    setFilters(f => ({ ...f, student_id: studentId || undefined, status: (status as LeaveStatus) || undefined, leave_type: (leaveType as LeaveType) || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined, page: 1 }));
  }, [studentId, status, leaveType, dateFrom, dateTo]);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_leave_requests(filters);
        setData(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ student_id: '', leave_type: 'sick', start_date: '', end_date: '', reason: '' });
    setModalOpen(true);
  };
  const openEdit = (item: LeaveRequestResponse) => {
    setEditItem(item);
    setForm({ student_id: item.student_id, leave_type: item.leave_type, start_date: item.start_date, end_date: item.end_date, reason: item.reason, supporting_document_url: item.supporting_document_url });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_leave_request(editItem.id, form as LeaveRequestUpdate);
        setData(d => d.map(x => x.id === updated.id ? updated : x));
        showToast('Request updated', 'success');
      } else {
        const created = await create_leave_request(form);
        setData(d => [created, ...d]);
        showToast('Request created', 'success');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleApprove = async (item: LeaveRequestResponse) => {
    if (!window.confirm('Approve this request?')) return;
    try {
      const updated = await approve_leave_request(item.id);
      setData(d => d.map(x => x.id === updated.id ? updated : x));
      showToast('Request approved', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openReject = (item: LeaveRequestResponse) => {
    setRejectItem(item);
    setRejectReason('');
    setRejectModalOpen(true);
  };
  const handleReject = async () => {
    if (!rejectItem || !rejectReason) return;
    setSaving(true);
    try {
      const updated = await reject_leave_request(rejectItem.id, { rejection_reason: rejectReason });
      setData(d => d.map(x => x.id === updated.id ? updated : x));
      showToast('Request rejected', 'success');
      setRejectModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this request?')) return;
    try {
      await delete_leave_request(id);
      setData(d => d.filter(x => x.id !== id));
      showToast('Request deleted', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<LeaveRequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'student_name', header: 'Student' },
    { key: 'leave_type', header: 'Type', render: v => <span className={`pill ${typePillClass[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'start_date', header: 'Start', render: v => String(v).slice(0, 10) },
    { key: 'end_date', header: 'End', render: v => String(v).slice(0, 10) },
    { key: 'duration_days', header: 'Days' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass[v as string]}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => String(v).slice(0, 10) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        {row.status === 'pending' && (
          <>
            <button className="btn btn-success btn-sm" onClick={() => handleApprove(row)}>Approve</button>
            <button className="btn btn-danger btn-sm" onClick={() => openReject(row)}>Reject</button>
            <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
            <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Requests</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Request</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Student</label>
          <select className="form-select" value={studentId} onChange={e => setStudentId(e.target.value)}>
            <option value="">All</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All</option>
            {LEAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Type</label>
          <select className="form-select" value={leaveType} onChange={e => setLeaveType(e.target.value)}>
            <option value="">All</option>
            {LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">From</label>
          <input className="form-input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">To</label>
          <input className="form-input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
      </div>
      <DataTable data={data} columns={columns} keyExtractor={r => r.id} loading={loading} emptyMessage="No leave requests found" emptyAction={<button className="btn btn-primary" onClick={openCreate}>Create your first request</button>} />
      <div className="pagination">
        <span className="pagination-info">Showing {data.length} of {total}</span>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span style={{ padding: '8px 12px' }}>Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Leave Request' : 'New Leave Request'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Student *</label><select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} disabled={!!editItem}><option value="">Select...</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Type *</label><select className="form-select" value={form.leave_type} onChange={e => setForm({ ...form, leave_type: e.target.value as LeaveType })}>{LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Start Date *</label><input className="form-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">End Date *</label><input className="form-input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div className="form-row-full"><div className="form-group"><label className="form-label">Reason *</label><textarea className="form-input form-textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></div></div>
              <div className="form-row-full"><div className="form-group"><label className="form-label">Supporting Document URL</label><input className="form-input" value={form.supporting_document_url || ''} onChange={e => setForm({ ...form, supporting_document_url: e.target.value })} /></div></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {rejectModalOpen && (
        <div className="modal-overlay" onClick={() => setRejectModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Leave Request</h3>
              <button className="modal-close" onClick={() => setRejectModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row-full"><div className="form-group"><label className="form-label">Rejection Reason *</label><textarea className="form-input form-textarea" value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Explain why this request is being rejected..." /></div></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRejectModalOpen(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={saving || !rejectReason}>{saving ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default LeaveRequestsPage;