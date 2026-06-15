import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_student, update_student, list_attendance_records } from '../api-client';
import type { StudentResponse, StudentUpdate, AttendanceResponse } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', graduated: 'pill-blue', suspended: 'pill-red' };
const attStatusPillClass: Record<string, string> = { present: 'pill-green', absent: 'pill-red', late: 'pill-yellow', excused: 'pill-blue' };
function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [studentRes, attendanceRes] = await Promise.all([
          get_student(id),
          list_attendance_records({ student_id: id, page_size: 50 })
        ]);
        setStudent(studentRes);
        setAttendance(attendanceRes.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!student) return;
    setForm({ first_name: student.first_name, last_name: student.last_name, email: student.email, phone: student.phone, program: student.program, address: student.address, emergency_contact_name: student.emergency_contact_name, emergency_contact_phone: student.emergency_contact_phone, status: student.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      showToast('Student updated', 'success');
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const attColumns: Column<AttendanceResponse>[] = [
    { key: 'recorded_at', header: 'Date', render: v => new Date(v as string).toLocaleString() },
    { key: 'course_name', header: 'Course' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${attStatusPillClass[v as string]}`}>{String(v)}</span> },
    { key: 'method', header: 'Method', render: v => String(v).replace('_', ' ') },
    { key: 'notes', header: 'Notes', render: v => v || '-' }
  ];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!student) return <div className="card"><p>Student not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '16px' }}>← Back</button>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>{student.student_number}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit Student</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{student.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.phone || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{student.date_of_birth}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{student.address || '-'}</span></div>
        </div>
        <div className="card">
          <h3 className="detail-section-title">Academic Information</h3>
          <div className="detail-row"><span className="detail-label">Program</span><span className="detail-value">{student.program}</span></div>
          <div className="detail-row"><span className="detail-label">Enrollment Date</span><span className="detail-value">{student.enrollment_date || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${statusPillClass[student.status]}`}>{student.status}</span></span></div>
          <div className="detail-row"><span className="detail-label">Attendance Rate</span><span className="detail-value">{student.attendance_rate !== undefined ? `${(student.attendance_rate * 100).toFixed(1)}%` : '-'}</span></div>
        </div>
        <div className="card">
          <h3 className="detail-section-title">Emergency Contact</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{student.emergency_contact_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.emergency_contact_phone || '-'}</span></div>
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Attendance History</h3>
        <DataTable data={attendance} columns={attColumns} keyExtractor={r => r.id} emptyMessage="No attendance records" />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Program</label><input className="form-input" value={form.program || ''} onChange={e => setForm({ ...form, program: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as StudentUpdate['status'] })}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row-full"><div className="form-group"><label className="form-label">Address</label><textarea className="form-input form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} /></div></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Emergency Contact</label><input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Phone</label><input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default StudentDetailPage;