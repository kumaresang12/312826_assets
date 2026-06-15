import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, get_student_attendance_summary, update_student, create_report } from '../api-client';
import type { Student, AttendanceSummary, StudentUpdate } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
export default function AttendanceSummaryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{type:'success'|'error',msg:string}|null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [s, sum] = await Promise.all([get_student(id), get_student_attendance_summary(id)]);
        setStudent(s);
        setSummary(sum);
        setForm({ first_name: s.first_name, last_name: s.last_name, email: s.email, enrollment_status: s.enrollment_status, grade_level: s.grade_level, department_id: s.department_id });
      } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
      setLoading(false);
    };
    load();
  }, [id]);
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      setModalOpen(false);
      setToast({type:'success',msg:'Student updated'});
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
    setSaving(false);
  };
  const handleExport = async () => {
    if (!id) return;
    try {
      const r = await create_report({ type: 'student_transcript', name: `Transcript - ${student?.first_name} ${student?.last_name}`, generated_by_id: id, parameters: { student_id: id } });
      navigate(`/reports/${r.id}`);
    } catch (e) { setToast({type:'error',msg:(e as Error).message}); }
  };
  if (loading) return <div className="page-content"><div className="skeleton" style={{height:400}} /></div>;
  if (!student) return <div className="page-content"><p>Student not found.</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/students')}>&larr; Back to Students</button>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
          <p className="page-subtitle">{student.student_id_number} • {student.email}</p>
        </div>
        <div style={{display:'flex',gap:12}}>
          <button className="btn btn-secondary" onClick={handleExport}>Export Transcript</button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>Edit Student</button>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-card-icon success"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg></div><div className="stat-value">{summary?.present_count ?? 0}</div><div className="stat-label">Present</div></div>
        <div className="stat-card"><div className="stat-card-icon error"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></div><div className="stat-value">{summary?.absent_count ?? 0}</div><div className="stat-label">Absent</div></div>
        <div className="stat-card"><div className="stat-card-icon warning"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div><div className="stat-value">{summary?.tardy_count ?? 0}</div><div className="stat-label">Tardy</div></div>
        <div className="stat-card"><div className="stat-card-icon info"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="24" height="24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div><div className="stat-value">{summary?.attendance_rate.toFixed(1) ?? 0}%</div><div className="stat-label">Attendance Rate</div></div>
      </div>
      <div className="card"><div className="card-header"><h3 className="card-title">Student Details</h3></div><div className="card-body">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${student.enrollment_status}`}>{student.enrollment_status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Grade Level</div><div className="detail-value">{student.grade_level || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Enrollment Date</div><div className="detail-value">{new Date(student.enrollment_date).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">At Risk</div><div className="detail-value">{student.is_at_risk ? <span className="pill pill-error">Yes</span> : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Total Sessions</div><div className="detail-value">{summary?.total_sessions ?? 0}</div></div>
        </div>
      </div></div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Student</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={form.first_name || ''} onChange={e => setForm({...form, first_name: e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={form.last_name || ''} onChange={e => setForm({...form, last_name: e.target.value})} /></div>
              </div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.enrollment_status || ''} onChange={e => setForm({...form, enrollment_status: e.target.value as StudentUpdate['enrollment_status']})}>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Grade Level</label><input className="form-input" value={form.grade_level || ''} onChange={e => setForm({...form, grade_level: e.target.value || null})} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}><span className="toast-message">{toast.msg}</span></div>}
    </div>
  );
}