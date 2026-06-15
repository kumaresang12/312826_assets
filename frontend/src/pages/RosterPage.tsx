import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, get_course_roster, update_course, list_attendance_sessions } from '../api-client';
import type { Course, CourseRoster, AttendanceSession, CourseUpdate } from '../types';
import { COURSE_STATUS_OPTIONS } from '../types';
export default function RosterPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [roster, setRoster] = useState<CourseRoster | null>(null);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'roster'|'sessions'>('roster');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CourseUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{type:'success'|'error',msg:string}|null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [c, r, s] = await Promise.all([get_course(id), get_course_roster(id, { include_photos: true }), list_attendance_sessions({ course_id: id, page_size: 50 })]);
        setCourse(c);
        setRoster(r);
        setSessions(s.items);
        setForm({ name: c.name, description: c.description, status: c.status, schedule: c.schedule, location: c.location, max_enrollment: c.max_enrollment });
      } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
      setLoading(false);
    };
    load();
  }, [id]);
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_course(id, form);
      setCourse(updated);
      setModalOpen(false);
      setToast({type:'success',msg:'Course updated'});
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setSaving(false);
  };
  if (loading) return <div className="page-content"><div className="skeleton" style={{height:400}} /></div>;
  if (!course) return <div className="page-content"><p>Course not found.</p></div>;
  return (
    <div className="page-content">
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/courses')}>&larr; Back to Courses</button>
          <h1 className="page-title">{course.name}</h1>
          <p className="page-subtitle">{course.course_code} • {course.term}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>Edit Course</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-value">{roster?.total_students ?? 0}</div><div className="stat-label">Enrolled Students</div></div>
        <div className="stat-card"><div className="stat-value">{sessions.length}</div><div className="stat-label">Sessions</div></div>
        <div className="stat-card"><div className="stat-value"><span className={`pill pill-${course.status}`}>{course.status}</span></div><div className="stat-label">Status</div></div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab === 'roster' ? 'active' : ''}`} onClick={() => setTab('roster')}>Roster</button>
        <button className={`tab ${tab === 'sessions' ? 'active' : ''}`} onClick={() => setTab('sessions')}>Attendance History</button>
      </div>
      {tab === 'roster' && (
        <div className="card"><div className="card-body" style={{padding:0}}>
          {!roster?.students.length ? (
            <div className="empty-state"><div className="empty-state-title">No students enrolled</div></div>
          ) : (
            <table className="data-table">
              <thead><tr><th>Student</th><th>ID</th><th>Email</th><th>Status</th><th>Attendance</th></tr></thead>
              <tbody>
                {roster.students.map(s => (
                  <tr key={s.student_id} onClick={() => navigate(`/students/${s.student_id}`)}>
                    <td><div className="user-cell"><div className="avatar avatar-sm">{s.first_name[0]}{s.last_name[0]}</div><span className="table-cell-primary">{s.first_name} {s.last_name}</span></div></td>
                    <td>{s.student_id_number}</td>
                    <td>{s.email}</td>
                    <td><span className={`pill pill-${s.enrollment_status}`}>{s.enrollment_status}</span></td>
                    <td>{s.attendance_rate !== null ? `${s.attendance_rate.toFixed(1)}%` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div></div>
      )}
      {tab === 'sessions' && (
        <div className="card"><div className="card-body" style={{padding:0}}>
          {!sessions.length ? (
            <div className="empty-state"><div className="empty-state-title">No attendance sessions</div></div>
          ) : (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Time</th><th>Status</th><th>Present</th><th>Absent</th></tr></thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id} onClick={() => navigate(`/attendance/session/${s.id}`)}>
                    <td className="table-cell-primary">{new Date(s.session_date).toLocaleDateString()}</td>
                    <td>{s.start_time} - {s.end_time}</td>
                    <td><span className={`pill pill-${s.status}`}>{s.status}</span></td>
                    <td>{s.present_count ?? '-'}</td>
                    <td>{s.absent_count ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div></div>
      )}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name ?? ''} onChange={e => setForm({...form, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description ?? ''} onChange={e => setForm({...form, description: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status ?? ''} onChange={e => setForm({...form, status: e.target.value as Course['status']})}>
                  {COURSE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Schedule</label>
                <input className="form-input" value={form.schedule ?? ''} onChange={e => setForm({...form, schedule: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input className="form-input" value={form.location ?? ''} onChange={e => setForm({...form, location: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Enrollment</label>
                <input className="form-input" type="number" value={form.max_enrollment ?? ''} onChange={e => setForm({...form, max_enrollment: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}