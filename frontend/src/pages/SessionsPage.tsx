import { useState, useEffect } from 'react';
import { list_sessions, create_session, update_session, delete_session, list_courses, list_locations, list_users, generate_session_qrcode } from '../api-client';
import type { SessionResponse, SessionCreate, SessionListParams, CourseResponse, LocationResponse, UserResponse, SessionStatus } from '../types';
import { SESSION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function SessionsPage() {
  const [data, setData] = useState<SessionResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [instructors, setInstructors] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SessionListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [qrModal, setQrModal] = useState<{ url: string; expires: string } | null>(null);
  const [editItem, setEditItem] = useState<SessionResponse | null>(null);
  const [form, setForm] = useState<SessionCreate>({ course_id: '', session_date: '', start_time: '', end_time: '', status: 'scheduled' });
  const [toast, setToast] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<string>('');
  const load = async () => { setLoading(true); try { const [res, c, l, i] = await Promise.all([list_sessions(filters), list_courses({ page_size: 100 }), list_locations({ page_size: 100 }), list_users({ role: 'instructor', page_size: 100 })]); setData(res.items); setTotal(res.total); setTotalPages(res.total_pages); setCourses(c.items); setLocations(l.items); setInstructors(i.items); } catch (e) { setToast((e as Error).message); } finally { setLoading(false); } };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ course_id: courses[0]?.id || '', session_date: new Date().toISOString().split('T')[0], start_time: '09:00', end_time: '10:00', status: 'scheduled' }); setModalOpen(true); };
  const handleEdit = (item: SessionResponse) => { setEditItem(item); setForm({ course_id: item.course_id, session_date: item.session_date, start_time: item.start_time, end_time: item.end_time, location_id: item.location_id || undefined, instructor_id: item.instructor_id || undefined, title: item.title || undefined, description: item.description || undefined, status: item.status }); setModalOpen(true); };
  const handleDelete = async (item: SessionResponse) => { if (window.confirm('Delete this session?')) { try { await delete_session(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_session(editItem.id, form); } else { await create_session(form); } setModalOpen(false); setToast(editItem ? 'Updated' : 'Created'); load(); } catch (e) { setToast((e as Error).message); } };
  const handleGenerateQR = async (item: SessionResponse) => { setQrLoading(item.id); try { const res = await generate_session_qrcode(item.id, {}); setQrModal({ url: res.qr_code_image_url, expires: res.expires_at }); } catch (e) { setToast((e as Error).message); } finally { setQrLoading(null); } };
  const columns: Column<SessionResponse>[] = [
    { key: 'session_date', header: 'Date' },
    { key: 'start_time', header: 'Start' },
    { key: 'end_time', header: 'End' },
    { key: 'course_id', header: 'Course', render: (v) => courses.find(c => c.id === v)?.name || String(v) },
    { key: 'location_id', header: 'Location', render: (v) => (v ? locations.find(l => l.id === v)?.name || String(v) : '-') },
    { key: 'instructor_id', header: 'Instructor', render: (v) => (v ? instructors.find(i => i.id === v)?.full_name || String(v) : '-') },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-secondary btn-sm" onClick={() => handleGenerateQR(row)} disabled={qrLoading === row.id}>{qrLoading === row.id ? '...' : 'QR'}</button>
        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>Delete</button>
      </div>
    )}
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Sessions</h1><button className="btn btn-primary" onClick={handleCreate}>+ New Session</button></div>
      <div className="filters">
        <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} placeholder="Filter by date" />
        <select value={filters.course_id || ''} onChange={e => setFilters({ ...filters, course_id: e.target.value || undefined, page: 1 })}><option value="">All Courses</option>{courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as SessionStatus | undefined, page: 1 })}><option value="">All Statuses</option>{SESSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No sessions found.</div> : <DataTable<SessionResponse> data={data} columns={columns} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Session' : 'New Session'}</h2>
            <div className="form-group"><label>Course *</label><select value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })}>{courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="form-group"><label>Date *</label><input type="date" value={form.session_date} onChange={e => setForm({ ...form, session_date: e.target.value })} /></div>
            <div className="form-group"><label>Start Time *</label><input type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} /></div>
            <div className="form-group"><label>End Time *</label><input type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} /></div>
            <div className="form-group"><label>Location</label><select value={form.location_id || ''} onChange={e => setForm({ ...form, location_id: e.target.value || undefined })}><option value="">None</option>{locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
            <div className="form-group"><label>Instructor</label><select value={form.instructor_id || ''} onChange={e => setForm({ ...form, instructor_id: e.target.value || undefined })}><option value="">None</option>{instructors.map(i => <option key={i.id} value={i.id}>{i.full_name}</option>)}</select></div>
            <div className="form-group"><label>Title</label><input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value || undefined })} /></div>
            <div className="form-group"><label>Description</label><textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || undefined })} /></div>
            <div className="form-group"><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>{SESSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {qrModal && (
        <div className="modal-overlay" onClick={() => setQrModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Session QR Code</h2>
            <div className="qr-display"><img src={qrModal.url} alt="QR Code" style={{ maxWidth: '100%' }} /></div>
            <p>Expires: {new Date(qrModal.expires).toLocaleString()}</p>
            <div className="modal-actions"><button className="btn btn-primary" onClick={() => setQrModal(null)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}