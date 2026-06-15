import { useState, useEffect } from 'react';
import { list_leave_requests, create_leave_request, update_leave_request, delete_leave_request, approve_leave_request, reject_leave_request, list_students } from '../api-client';
import type { LeaveRequestResponse, LeaveRequestCreate, LeaveRequestListParams, StudentResponse } from '../types';
import { LEAVE_TYPE_OPTIONS, LEAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function LeaveRequestsPage() {
  const [data, setData] = useState<LeaveRequestResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LeaveRequestListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<LeaveRequestResponse | null>(null);
  const [form, setForm] = useState<LeaveRequestCreate>({ student_id: '', leave_type: 'sick', start_date: '', end_date: '', reason: '' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const [res, stud] = await Promise.all([list_leave_requests(filters), list_students({ page_size: 100 })]);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setStudents(stud.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ student_id: students[0]?.id || '', leave_type: 'sick', start_date: new Date().toISOString().split('T')[0], end_date: new Date().toISOString().split('T')[0], reason: '' }); setModalOpen(true); };
  const handleEdit = (item: LeaveRequestResponse) => { setEditItem(item); setForm({ student_id: item.student_id, leave_type: item.leave_type, start_date: item.start_date, end_date: item.end_date, reason: item.reason, supporting_document_url: item.supporting_document_url || undefined }); setModalOpen(true); };
  const handleDelete = async (item: LeaveRequestResponse) => { if (window.confirm('Delete this leave request?')) { try { await delete_leave_request(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_leave_request(editItem.id, form); } else { await create_leave_request(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const handleApprove = async (item: LeaveRequestResponse) => { try { await approve_leave_request(item.id, {}); setToast('Approved'); load(); } catch (e) { setToast((e as Error).message); } };
  const handleReject = async (item: LeaveRequestResponse) => { const reason = prompt('Rejection reason:'); if (reason) { try { await reject_leave_request(item.id, { rejection_reason: reason }); setToast('Rejected'); load(); } catch (e) { setToast((e as Error).message); } } };
  const columns: Column<LeaveRequestResponse>[] = [
    { key: 'student_id', header: 'Student', render: v => students.find(s => s.id === v)?.student_number || String(v) },
    { key: 'leave_type', header: 'Type' },
    { key: 'start_date', header: 'Start' },
    { key: 'end_date', header: 'End' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'approved' ? 'green' : v === 'rejected' ? 'red' : v === 'pending' ? 'yellow' : 'gray'}`}>{String(v)}</span> },
    { key: 'reason', header: 'Reason', render: v => String(v).substring(0, 50) + (String(v).length > 50 ? '...' : '') },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Leave Requests</h1><button className="btn btn-primary" onClick={handleCreate}>+ New Request</button></div>
      <div className="filters">
        <select value={filters.student_id || ''} onChange={e => setFilters({ ...filters, student_id: e.target.value || undefined, page: 1 })}><option value="">All Students</option>{students.map(s => <option key={s.id} value={s.id}>{s.student_number}</option>)}</select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as LeaveRequestListParams['status'] || undefined, page: 1 })}><option value="">All Statuses</option>{LEAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
        <select value={filters.leave_type || ''} onChange={e => setFilters({ ...filters, leave_type: e.target.value as LeaveRequestListParams['leave_type'] || undefined, page: 1 })}><option value="">All Types</option>{LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No leave requests found.</div> : <DataTable<LeaveRequestResponse> data={data} columns={columns} onRowClick={handleEdit} actions={row => (<>{row.status === 'pending' && <><button className="btn btn-success btn-sm" onClick={() => handleApprove(row)}>Approve</button><button className="btn btn-danger btn-sm" onClick={() => handleReject(row)}>Reject</button></>}<button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>Delete</button></>)} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Leave Request' : 'New Leave Request'}</h2>
            <div className="form-group"><label>Student *</label><select value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} disabled={!!editItem}>{students.map(s => <option key={s.id} value={s.id}>{s.student_number}</option>)}</select></div>
            <div className="form-group"><label>Type *</label><select value={form.leave_type} onChange={e => setForm({ ...form, leave_type: e.target.value as LeaveRequestCreate['leave_type'] })}>{LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label>Start Date *</label><input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
            <div className="form-group"><label>End Date *</label><input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
            <div className="form-group"><label>Reason *</label><textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Submit'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}