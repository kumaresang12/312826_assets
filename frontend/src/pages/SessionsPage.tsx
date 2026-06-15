import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course_sessions, create_class_session, get_course } from '../api-client';
import type { ClassSessionResponse, ClassSessionCreateRequest, CourseResponse } from '../types';
import { SESSION_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
export default function SessionsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [items, setItems] = useState<ClassSessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<ClassSessionCreateRequest>({ session_date: '', start_time: '', end_time: '', session_type: 'regular' });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [courseRes, sessionsRes] = await Promise.all([get_course(id), get_course_sessions(id)]);
        setCourse(courseRes);
        setItems(sessionsRes.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleCreate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await create_class_session(id, form);
      setModal(false);
      const res = await get_course_sessions(id);
      setItems(res.items);
      setToast('Session created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const columns = [
    { key: 'session_date' as keyof ClassSessionResponse, header: 'Date' },
    { key: 'start_time' as keyof ClassSessionResponse, header: 'Time', render: (_: unknown, row: ClassSessionResponse) => `${row.start_time} - ${row.end_time}` },
    { key: 'session_type' as keyof ClassSessionResponse, header: 'Type', render: (v: unknown) => <span className="badge badge-info">{String(v)}</span> },
    { key: 'status' as keyof ClassSessionResponse, header: 'Status', render: (v: unknown) => <span className={`badge ${v === 'completed' ? 'badge-success' : v === 'cancelled' ? 'badge-danger' : 'badge-neutral'}`}>{String(v)}</span> },
    { key: 'attendance_submitted' as keyof ClassSessionResponse, header: 'Attendance', render: (v: unknown) => v ? <span className="badge badge-success">Submitted</span> : <span className="badge badge-warning">Pending</span> },
    { key: 'present_count' as keyof ClassSessionResponse, header: 'Present', render: (_: unknown, row: ClassSessionResponse) => `${row.present_count}/${row.total_students}` },
    { key: 'id' as keyof ClassSessionResponse, header: 'Actions', render: (_: unknown, row: ClassSessionResponse) => (
      <div className="action-buttons">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/class-sessions/${row.id}`); }}>View</button>
      </div>
    )}
  ];
  if (loading) return <div className="loading-container"><div className="loading-spinner" /></div>;
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Class Sessions</h1>
          <p className="page-subtitle">{course?.course_code} - {course?.course_name}</p>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-secondary" onClick={() => navigate(`/courses/${id}`)}>Back to Course</button>
          <button className="btn btn-primary" onClick={() => { setForm({ session_date: '', start_time: '', end_time: '', session_type: 'regular' }); setModal(true); }}>+ Add Session</button>
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} emptyMessage="No sessions found" />
      </div>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Session</h2>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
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
              <label className="form-label">Type</label>
              <select className="form-select" value={form.session_type} onChange={e => setForm({ ...form, session_type: e.target.value as ClassSessionCreateRequest['session_type'] })}>
                {SESSION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-input" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value || null })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}