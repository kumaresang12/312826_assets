import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_attendance } from '../api-client';
import type { Student, StudentUpdate, Attendance, AttendanceListParams, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<StudentUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [studentData, attendanceData] = await Promise.all([
        get_student(id),
        list_attendance({ student_id: id, page_size: 50 })
      ]);
      setStudent(studentData);
      setAttendance(attendanceData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name, last_name: student.last_name, email: student.email,
      phone: student.phone, date_of_birth: student.date_of_birth, status: student.status,
      program: student.program, emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone, address: student.address
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      await update_student(id, form);
      showToast('Student updated successfully', 'success');
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusColor = (status: string): string => {
    const colors: Record<string, string> = {
      present: 'green', absent: 'red', late: 'yellow', excused: 'blue', sick: 'orange'
    };
    return colors[status] || 'gray';
  };
  const attendanceColumns: Column<Attendance>[] = [
    { key: 'date', header: 'Date' },
    { key: 'course_name', header: 'Course' },
    { key: 'status', header: 'Status', render: (v) => (
      <span className={`pill ${getStatusColor(String(v))}`}>{String(v)}</span>
    )},
    { key: 'notes', header: 'Notes', render: (v) => v || '-' }
  ];
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!student) return <div className="card"><p>Student not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-group">
          <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
          <div>
            <h1 className="page-title">{student.first_name} {student.last_name}</h1>
            <p className="page-subtitle">{student.student_id} • {student.program}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Student</button>
      </div>
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="detail-grid">
          <div className="detail-item">
            <p className="detail-label">Email</p>
            <p className="detail-value">{student.email}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Phone</p>
            <p className="detail-value">{student.phone || '-'}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Date of Birth</p>
            <p className="detail-value">{student.date_of_birth}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Status</p>
            <span className={`pill ${student.status === 'active' ? 'green' : student.status === 'suspended' ? 'red' : student.status === 'graduated' ? 'blue' : 'gray'}`}>
              {student.status}
            </span>
          </div>
          <div className="detail-item">
            <p className="detail-label">Enrollment Date</p>
            <p className="detail-value">{student.enrollment_date}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Attendance</p>
            <span className={`pill ${(student.attendance_percentage ?? 0) >= 75 ? 'green' : 'red'}`}>
              {student.attendance_percentage !== null ? `${student.attendance_percentage.toFixed(1)}%` : '-'}
            </span>
          </div>
          <div className="detail-item">
            <p className="detail-label">Emergency Contact</p>
            <p className="detail-value">{student.emergency_contact_name || '-'}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Emergency Phone</p>
            <p className="detail-value">{student.emergency_contact_phone || '-'}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Address</p>
            <p className="detail-value">{student.address || '-'}</p>
          </div>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Attendance History</h3>
        <DataTable data={attendance} columns={attendanceColumns} emptyMessage="No attendance records found" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={form.first_name || ''}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={form.last_name || ''}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={form.email || ''}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={form.phone || ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || ''}
                    onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Program</label>
                <input type="text" className="form-input" value={form.program || ''}
                  onChange={(e) => setForm({ ...form, program: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}