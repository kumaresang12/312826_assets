import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_orientation_sessions, create_orientation_session, update_orientation_session, delete_orientation_session, list_students, enroll_student_in_session, update_enrollment, delete_enrollment } from '../api-client';
import type { OrientationSessionResponse, OrientationSessionCreate, OrientationSessionUpdate, SessionListParams, StudentResponse, EnrollmentResponse, AttendanceStatus, SessionStatus } from '../types';
import { SESSION_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function OrientationSessionsPage() {
  const [searchParams] = useSearchParams();
  const [sessions, setSessions] = useState<OrientationSessionResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as SessionStatus | null;
  const [filters, setFilters] = useState<SessionListParams>({
    status: initialStatus || undefined,
    date_from: undefined,
    date_to: undefined,
    page: 1,
    page_size: 20
  });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSession, setEditingSession] = useState<OrientationSessionResponse | null>(null);
  const [form, setForm] = useState<OrientationSessionCreate>({
    title: '', description: '', session_date: '', start_time: '', end_time: '', location: '', capacity: 50
  });
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollSessionId, setEnrollSessionId] = useState<string | null>(null);
  const [enrollStudentId, setEnrollStudentId] = useState('');
  const [saving, setSaving] = useState(false);
  const loadData = async (params: SessionListParams) => {
    setLoading(true);
    try {
      const data = await list_orientation_sessions(params);
      setSessions(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadStudents = async () => {
    try {
      const data = await list_students({ page_size: 100 });
      setStudents(data.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadStudents(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditingSession(null);
    setForm({ title: '', description: '', session_date: '', start_time: '', end_time: '', location: '', capacity: 50 });
    setShowModal(true);
  };
  const openEdit = (s: OrientationSessionResponse) => {
    setEditingSession(s);
    setForm({
      title: s.title, description: s.description || '', session_date: s.session_date,
      start_time: s.start_time, end_time: s.end_time, location: s.location, capacity: s.capacity
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingSession) {
        const updateData: OrientationSessionUpdate = { ...form };
        await update_orientation_session(editingSession.id, updateData);
        setToast('Session updated');
      } else {
        await create_orientation_session(form);
        setToast('Session created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this session?')) return;
    try {
      await delete_orientation_session(id);
      setToast('Session deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };
  const openEnroll = (sessionId: string) => {
    setEnrollSessionId(sessionId);
    setEnrollStudentId('');
    setShowEnrollModal(true);
  };
  const handleEnroll = async () => {
    if (!enrollSessionId || !enrollStudentId) return;
    setSaving(true);
    try {
      await enroll_student_in_session(enrollSessionId, enrollStudentId);
      setToast('Student enrolled');
      setShowEnrollModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleAttendanceChange = async (enrollmentId: string, status: AttendanceStatus) => {
    try {
      await update_enrollment(enrollmentId, { attendance_status: status });
      setToast('Attendance updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleRemoveEnrollment = async (enrollmentId: string) => {
    if (!window.confirm('Remove this enrollment?')) return;
    try {
      await delete_enrollment(enrollmentId);
      setToast('Enrollment removed');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const getAvailableStudents = (session: OrientationSessionResponse) => {
    const enrolledIds = session.enrollments.map(e => e.student_id);
    return students.filter(s => !enrolledIds.includes(s.id));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orientation Sessions ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Session</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value || undefined) as SessionStatus | undefined, page: 1 }))}>
          <option value="">All Status</option>
          {SESSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <input className="filter-input" type="date" placeholder="From date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input className="filter-input" type="date" placeholder="To date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Error: {error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : sessions.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📅</div><p>No sessions found</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr><th></th><th>Title</th><th>Date</th><th>Time</th><th>Location</th><th>Capacity</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {sessions.map(session => (
                  <>
                    <tr key={session.id}>
                      <td><button className="icon-btn" onClick={() => toggleExpand(session.id)}>{expandedId === session.id ? '▼' : '▶'}</button></td>
                      <td>{session.title}</td>
                      <td>{session.session_date}</td>
                      <td>{session.start_time} - {session.end_time}</td>
                      <td>{session.location}</td>
                      <td>{session.enrolled_count}/{session.capacity}</td>
                      <td><span className={`pill pill-${session.status}`}>{session.status.replace(/_/g, ' ')}</span></td>
                      <td>
                        <div className="actions">
                          <button className="icon-btn" onClick={() => openEdit(session)} title="Edit">✏️</button>
                          <button className="icon-btn danger" onClick={() => handleDelete(session.id)} title="Delete">🗑️</button>
                        </div>
                      </td>
                    </tr>
                    {expandedId === session.id && (
                      <tr className="expand-row">
                        <td colSpan={8}>
                          <div className="expand-content">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                              <strong>Enrollments ({session.enrollments.length})</strong>
                              {session.enrolled_count < session.capacity && (
                                <button className="btn btn-primary btn-sm" onClick={() => openEnroll(session.id)}>+ Enroll Student</button>
                              )}
                            </div>
                            {session.enrollments.length === 0 ? (
                              <div style={{ color: 'var(--text-muted)' }}>No students enrolled yet</div>
                            ) : (
                              <table>
                                <thead><tr><th>Student</th><th>Email</th><th>Attendance</th><th>Actions</th></tr></thead>
                                <tbody>
                                  {session.enrollments.map((e: EnrollmentResponse) => (
                                    <tr key={e.id}>
                                      <td>{e.student_name}</td>
                                      <td>{e.student_email}</td>
                                      <td>
                                        <select className="filter-select" value={e.attendance_status} onChange={ev => handleAttendanceChange(e.id, ev.target.value as AttendanceStatus)} style={{ minWidth: '100px' }}>
                                          {ATTENDANCE_STATUS_OPTIONS.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
                                        </select>
                                      </td>
                                      <td>
                                        <button className="icon-btn danger" onClick={() => handleRemoveEnrollment(e.id)} title="Remove">🗑️</button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingSession ? 'Edit Session' : 'Create Session'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date</label>
                <input className="form-input" type="date" value={form.session_date} onChange={e => setForm({ ...form, session_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Time</label>
                <input className="form-input" type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">End Time</label>
                <input className="form-input" type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Location</label>
                <input className="form-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Capacity</label>
                <input className="form-input" type="number" min="1" value={form.capacity} onChange={e => setForm({ ...form, capacity: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.title || !form.session_date || !form.start_time || !form.end_time || !form.location || form.capacity < 1}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEnrollModal && enrollSessionId && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Enroll Student</h3>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Student</label>
                <select className="form-select" value={enrollStudentId} onChange={e => setEnrollStudentId(e.target.value)}>
                  <option value="">-- Select Student --</option>
                  {getAvailableStudents(sessions.find(s => s.id === enrollSessionId)!).map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.email})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={saving || !enrollStudentId}>
                {saving ? 'Enrolling...' : 'Enroll'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}