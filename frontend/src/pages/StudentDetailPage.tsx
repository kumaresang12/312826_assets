import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_attendance } from '../api-client';
import type { StudentResponse, StudentUpdate, AttendanceResponse, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [s, a] = await Promise.all([
          get_student(id),
          list_attendance({ student_id: id, page_size: 10 })
        ]);
        setStudent(s);
        setAttendance(a.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      date_of_birth: student.date_of_birth,
      address: student.address,
      program: student.program,
      status: student.status,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      showToast('Student updated', 'success');
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!student) return <div className="card"><p>Student not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/students')}>← Back</button>
          <h1 className="detail-title" style={{ marginTop: '12px' }}>{student.first_name} {student.last_name}</h1>
          <p className="detail-subtitle">{student.student_id} • {student.program}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditModal}>Edit Student</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="section-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{student.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.phone || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{student.date_of_birth}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{student.address || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="section-title">Academic Information</h3>
          <div className="detail-row"><span className="detail-label">Program</span><span className="detail-value">{student.program}</span></div>
          <div className="detail-row"><span className="detail-label">Enrollment Date</span><span className="detail-value">{student.enrollment_date || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${student.status}`}>{student.status}</span></div>
          <div className="detail-row">
            <span className="detail-label">Attendance</span>
            <span className="detail-value" style={{ color: student.attendance_percentage < 75 ? 'var(--danger)' : 'var(--success)' }}>
              {student.attendance_percentage.toFixed(1)}%
              {student.attendance_percentage < 75 && <span className="warning-icon">⚠️</span>}
            </span>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="section-title">Emergency Contact</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{student.emergency_contact_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.emergency_contact_phone || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="section-title">Recent Attendance</h3>
          {attendance.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No attendance records</p>
          ) : (
            <table className="table" style={{ margin: '-12px' }}>
              <thead>
                <tr><th>Date</th><th>Course</th><th>Status</th></tr>
              </thead>
              <tbody>
                {attendance.map(a => (
                  <tr key={a.id}>
                    <td>{new Date(a.attendance_date).toLocaleDateString()}</td>
                    <td>{a.course_name}</td>
                    <td><span className={`pill ${a.status}`}>{a.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Email</label>
                  <input className="input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input className="input" type="date" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Address</label>
                  <input className="input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <input className="input" value={form.program || ''} onChange={e => setForm({ ...form, program: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as StudentStatus })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact</label>
                  <input className="input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Phone</label>
                  <input className="input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}