import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_session, update_session, list_attendance_records, mark_attendance, update_attendance, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { SessionResponse, SessionUpdateRequest, AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams, SessionStatus, AttendanceStatus, VerificationMethod, UserResponse } from '../types';
import { SESSION_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS, VERIFICATION_METHOD_OPTIONS } from '../types';

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [editAttendance, setEditAttendance] = useState<AttendanceResponse | null>(null);
  const [students, setStudents] = useState<UserResponse[]>([]);
  const [editForm, setEditForm] = useState<SessionUpdateRequest>({});
  const [markForm, setMarkForm] = useState<AttendanceCreateRequest>({ session_id: '', user_id: '', status: 'present', verification_method: 'manual' });
  const [editAttForm, setEditAttForm] = useState<AttendanceUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const loadSession = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_session(id);
      setSession(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAttendance = async (params: AttendanceListParams = {}) => {
    if (!id) return;
    setAttendanceLoading(true);
    try {
      const res = await list_attendance_records({ session_id: id, ...params, page_size: 100 });
      setAttendance(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAttendanceLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const res = await list_users({ role: 'student', status: 'active', page_size: 100 });
      setStudents(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  useEffect(() => {
    loadSession();
    loadAttendance();
    loadStudents();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleEditSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setSubmitting(true);
    try {
      await update_session(session.id, editForm);
      setToast('Session updated successfully');
      setShowEditModal(false);
      loadSession();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await mark_attendance({ ...markForm, session_id: id! });
      setToast('Attendance marked successfully');
      setShowMarkModal(false);
      setMarkForm({ session_id: '', user_id: '', status: 'present', verification_method: 'manual' });
      loadAttendance();
      loadSession();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAttendance) return;
    setSubmitting(true);
    try {
      await update_attendance(editAttendance.id, editAttForm);
      setToast('Attendance updated successfully');
      setEditAttendance(null);
      loadAttendance();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditSession = () => {
    if (!session) return;
    setEditForm({
      name: session.name,
      description: session.description,
      status: session.status,
      scheduled_start: session.scheduled_start.slice(0, 16),
      scheduled_end: session.scheduled_end.slice(0, 16),
      late_threshold_minutes: session.late_threshold_minutes
    });
    setShowEditModal(true);
  };

  const openEditAttendance = (att: AttendanceResponse) => {
    setEditAttendance(att);
    setEditAttForm({ status: att.status, notes: att.notes });
  };

  const getStatusPill = (status: AttendanceStatus) => {
    const cls = status === 'present' ? 'pill-green' : status === 'absent' ? 'pill-red' : status === 'late' ? 'pill-orange' : 'pill-blue';
    return <span className={`pill ${cls}`}>{status}</span>;
  };

  const getMethodPill = (method: VerificationMethod) => {
    const cls = method === 'facial' ? 'pill-purple' : method === 'geofence' ? 'pill-blue' : 'pill-gray';
    return <span className={`pill ${cls}`}>{method}</span>;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'user_name', header: 'Student' },
    { key: 'session_name', header: 'Session' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as AttendanceStatus) },
    { key: 'verification_method', header: 'Method', render: v => getMethodPill(v as VerificationMethod) },
    { key: 'marked_at', header: 'Marked At', render: v => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEditAttendance(row)} title="Edit">✏️</button>
        </div>
      )
    }
  ];

  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Session Details</h1></div>
        <div className="loading-spinner"><div className="spinner" /></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Session Details</h1></div>
        <div className="card"><p>Session not found.</p></div>
      </div>
    );
  }

  const getSessionStatusPill = (status: SessionStatus) => {
    const cls = status === 'scheduled' ? 'pill-blue' : status === 'active' ? 'pill-green' : status === 'completed' ? 'pill-gray' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };

  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{session.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEditSession}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowMarkModal(true)}>+ Mark Attendance</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getSessionStatusPill(session.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Teacher</div>
            <div className="detail-value">{session.teacher_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Location</div>
            <div className="detail-value">{session.geofence_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Scheduled Start</div>
            <div className="detail-value">{formatDate(session.scheduled_start)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Scheduled End</div>
            <div className="detail-value">{formatDate(session.scheduled_end)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Late Threshold</div>
            <div className="detail-value">{session.late_threshold_minutes} min</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Attendance Count</div>
            <div className="detail-value">{session.attendance_count}</div>
          </div>
        </div>
        {session.description && (
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{session.description}</div>
          </div>
        )}
      </div>
      <h2 className="section-title">Attendance Records ({total})</h2>
      <DataTable data={attendance} columns={columns} loading={attendanceLoading} emptyMessage="No attendance records yet." />
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Session</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSession}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as SessionStatus })}>
                    {SESSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled Start</label>
                  <input type="datetime-local" className="form-input" value={editForm.scheduled_start || ''} onChange={e => setEditForm({ ...editForm, scheduled_start: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled End</label>
                  <input type="datetime-local" className="form-input" value={editForm.scheduled_end || ''} onChange={e => setEditForm({ ...editForm, scheduled_end: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showMarkModal && (
        <div className="modal-overlay" onClick={() => setShowMarkModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button className="modal-close" onClick={() => setShowMarkModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleMarkAttendance}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student <span className="required">*</span></label>
                  <select className="form-select" value={markForm.user_id} onChange={e => setMarkForm({ ...markForm, user_id: e.target.value })} required>
                    <option value="">Select student</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={markForm.status} onChange={e => setMarkForm({ ...markForm, status: e.target.value as AttendanceStatus })} required>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Verification Method <span className="required">*</span></label>
                  <select className="form-select" value={markForm.verification_method} onChange={e => setMarkForm({ ...markForm, verification_method: e.target.value as VerificationMethod })} required>
                    {VERIFICATION_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={markForm.notes || ''} onChange={e => setMarkForm({ ...markForm, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMarkModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Marking...' : 'Mark Attendance'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editAttendance && (
        <div className="modal-overlay" onClick={() => setEditAttendance(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Attendance</h2>
              <button className="modal-close" onClick={() => setEditAttendance(null)}>&times;</button>
            </div>
            <form onSubmit={handleUpdateAttendance}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editAttForm.status || ''} onChange={e => setEditAttForm({ ...editAttForm, status: e.target.value as AttendanceStatus })}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={editAttForm.notes || ''} onChange={e => setEditAttForm({ ...editAttForm, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditAttendance(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}