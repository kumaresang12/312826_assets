import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_attendance_records } from '../api-client';
import type { StudentResponse, StudentUpdate, AttendanceResponse, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [studentData, attendanceData] = await Promise.all([get_student(id), list_attendance_records({ student_id: id, page_size: 50 })]);
      setStudent(studentData);
      setAttendance(attendanceData.items);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!student) return;
    setForm({ first_name: student.first_name, last_name: student.last_name, email: student.email, phone: student.phone, date_of_birth: student.date_of_birth, address: student.address, program: student.program, status: student.status, emergency_contact_name: student.emergency_contact_name, emergency_contact_phone: student.emergency_contact_phone });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_student(id, form);
      showToast('success', 'Student updated');
      setEditModal(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const getStatusPill = (status: string) => {
    const cls = status === 'active' ? 'pill-success' : status === 'inactive' ? 'pill-gray' : status === 'graduated' ? 'pill-info' : 'pill-danger';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getAttendanceStatusPill = (status: string) => {
    const cls = status === 'present' ? 'pill-success' : status === 'absent' ? 'pill-danger' : status === 'late' ? 'pill-warning' : status === 'excused' ? 'pill-info' : 'pill-purple';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const attendanceColumns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'course_code', header: 'Course Code' },
    { key: 'course_name', header: 'Course Name' },
    { key: 'status', header: 'Status', render: (_, r) => getAttendanceStatusPill(r.status) },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!student) return <div className="card">Student not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-info">
          <h1>{student.first_name} {student.last_name}</h1>
          <p>Student ID: {student.student_id} • {student.email}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEdit}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Edit
          </button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item"><div className="detail-item-label">Status</div><div className="detail-item-value">{getStatusPill(student.status)}</div></div>
        <div className="detail-item"><div className="detail-item-label">Program</div><div className="detail-item-value">{student.program || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Attendance</div><div className="detail-item-value">{student.attendance_percentage !== null ? <span className={`attendance-badge ${student.attendance_percentage >= 90 ? 'good' : student.attendance_percentage >= 75 ? 'warning' : 'danger'}`}>{student.attendance_percentage.toFixed(1)}%</span> : '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Date of Birth</div><div className="detail-item-value">{student.date_of_birth}</div></div>
        <div className="detail-item"><div className="detail-item-label">Phone</div><div className="detail-item-value">{student.phone || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Address</div><div className="detail-item-value">{student.address || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Emergency Contact</div><div className="detail-item-value">{student.emergency_contact_name || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Emergency Phone</div><div className="detail-item-value">{student.emergency_contact_phone || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Enrolled Since</div><div className="detail-item-value">{new Date(student.created_at).toLocaleDateString()}</div></div>
      </div>
      <div className="card">
        <h2 className="section-title">Attendance History</h2>
        <DataTable data={attendance} columns={attendanceColumns} keyExtractor={r => r.id} />
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="btn-icon" onClick={() => setEditModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input type="text" className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input type="text" className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Program</label><input type="text" className="form-input" value={form.program || ''} onChange={e => setForm({ ...form, program: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as StudentStatus })}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value || null })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Emergency Contact Name</label><input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact Phone</label><input type="text" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value || null })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}