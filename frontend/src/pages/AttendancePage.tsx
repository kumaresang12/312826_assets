import { useState, useEffect } from 'react';
import { list_attendance_records, record_attendance, update_attendance, delete_attendance, list_sessions, list_students } from '../api-client';
import type { AttendanceResponse, AttendanceCreate, AttendanceListParams, SessionResponse, StudentResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS, CHECK_IN_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [data, setData] = useState<AttendanceResponse[]>([]);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceCreate>({ session_id: '', student_id: '', status: 'present', check_in_method: 'manual' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const [res, sess, stud] = await Promise.all([list_attendance_records(filters), list_sessions({ page_size: 100 }), list_students({ page_size: 100 })]);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setSessions(sess.items); setStudents(stud.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ session_id: sessions[0]?.id || '', student_id: students[0]?.id || '', status: 'present', check_in_method: 'manual' }); setModalOpen(true); };
  const handleEdit = (item: AttendanceResponse) => { setEditItem(item); setForm({ session_id: item.session_id, student_id: item.student_id, status: item.status, check_in_method: item.check_in_method || 'manual', check_in_time: item.check_in_time || undefined, check_out_time: item.check_out_time || undefined, notes: item.notes || undefined }); setModalOpen(true); };
  const handleDelete = async (item: AttendanceResponse) => { if (window.confirm('Delete this attendance record?')) { try { await delete_attendance(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_attendance(editItem.id, form); } else { await record_attendance(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'session_id', header: 'Session', render: v => sessions.find(s => s.id === v)?.title || String(v) },
    { key: 'student_id', header: 'Student', render: v => students.find(s => s.id === v)?.student_number || String(v) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'present' ? 'green' : v === 'absent' ? 'red' : v === 'late' ? 'yellow' : 'blue'}`}>{String(v)}</span> },
    { key: 'check_in_method', header: 'Method' },
    { key: 'check_in_time', header: 'Check In', render: v => v ? new Date(String(v)).toLocaleTimeString() : '-' },
    { key: 'check_out_time', header: 'Check Out', render: v => v ? new Date(String(v)).toLocaleTimeString() : '-' },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Attendance</h1><button className="btn btn-primary" onClick={handleCreate}>+ Record Attendance</button></div>
      <div className="filters">
        <select value={filters.session_id || ''} onChange={e => setFilters({ ...filters, session_id: e.target.value || undefined, page: 1 })}><option value="">All Sessions</option>{sessions.map(s => <option key={s.id} value={s.id}>{s.title || s.session_date}</option>)}</select>
        <select value={filters.student_id || ''} onChange={e => setFilters({ ...filters, student_id: e.target.value || undefined, page: 1 })}><option value="">All Students</option>{students.map(s => <option key={s.id} value={s.id}>{s.student_number}</option>)}</select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as AttendanceListParams['status'] || undefined, page: 1 })}><option value="">All Statuses</option>{ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No attendance records found.</div> : <DataTable<AttendanceResponse> data={data} columns={columns} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>Delete</button></>)} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Attendance' : 'Record Attendance'}</h2>
            <div className="form-group"><label>Session *</label><select value={form.session_id} onChange={e => setForm({ ...form, session_id: e.target.value })} disabled={!!editItem}>{sessions.map(s => <option key={s.id} value={s.id}>{s.title || s.session_date}</option>)}</select></div>
            <div className="form-group"><label>Student *</label><select value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} disabled={!!editItem}>{students.map(s => <option key={s.id} value={s.id}>{s.student_number}</option>)}</select></div>
            <div className="form-group"><label>Status *</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AttendanceCreate['status'] })}>{ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="form-group"><label>Method</label><select value={form.check_in_method} onChange={e => setForm({ ...form, check_in_method: e.target.value as AttendanceCreate['check_in_method'] })}>{CHECK_IN_METHOD_OPTIONS.map((m: string) => <option key={m} value={m}>{m}</option>)}</select></div>
            <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || undefined })} /></div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}