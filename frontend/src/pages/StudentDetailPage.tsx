import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, get_attendance_records } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { StudentResponse, StudentUpdate, AttendanceResponse } from '../types';
import { GRADE_LEVEL_OPTIONS, STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [studentData, attendanceData] = await Promise.all([get_student(id), get_attendance_records({ student_id: id, page_size: 50 })]);
      setStudent(studentData);
      setAttendance(attendanceData.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!student) return;
    setForm({ full_name: student.full_name, email: student.email, phone: student.phone || '', grade_level: student.grade_level, emergency_contact_name: student.emergency_contact_name || '', emergency_contact_phone: student.emergency_contact_phone || '', status: student.status });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      setShowModal(false);
      setToast('Student updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const getStatusPill = (status: string) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : status === 'graduated' ? 'pill-blue' : 'pill-orange';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getAttendanceStatusPill = (status: string) => {
    const cls = status === 'present' ? 'pill-green' : status === 'absent' ? 'pill-red' : status === 'late' ? 'pill-yellow' : 'pill-blue';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const attendanceColumns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: v => getAttendanceStatusPill(v as string) },
    { key: 'time_in', header: 'Time In', render: v => v || '—' },
    { key: 'notes', header: 'Notes', render: v => v || '—' }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!student) return <div className="empty-state"><p>Student not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="detail-title" style={{ marginTop: '0.5rem' }}>{student.full_name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit Student</button>
        </div>
      </div>
      <div className="detail-card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Student Number</div><div className="detail-value">{student.student_number}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{student.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone || '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Grade Level</div><div className="detail-value">Grade {student.grade_level}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(student.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Enrolled Classes</div><div className="detail-value">{student.enrolled_classes_count}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{student.emergency_contact_name || '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Phone</div><div className="detail-value">{student.emergency_contact_phone || '—'}</div></div>
        </div>
      </div>
      <h2 className="section-title">Attendance History</h2>
      <div className="table-container">
        <DataTable<AttendanceResponse> data={attendance} columns={attendanceColumns} emptyMessage="No attendance records" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-input" value={form.full_name || ''} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <select className="form-select" value={form.grade_level || ''} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value as typeof f.grade_level }))}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>Grade {g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input type="text" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof f.status }))}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}