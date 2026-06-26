import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, update_class, get_class_students, enroll_student_in_class, unenroll_student_from_class, get_students, create_bulk_attendance } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ClassResponse, ClassUpdate, StudentResponse, BulkAttendanceRecord, AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<ClassResponse | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<StudentResponse[]>([]);
  const [allStudents, setAllStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [form, setForm] = useState<ClassUpdate>({});
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<BulkAttendanceRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [classRes, studentsRes, allStudentsRes] = await Promise.all([get_class(id), get_class_students(id), get_students({ page_size: 100 })]);
      setClassData(classRes);
      setEnrolledStudents(studentsRes.items);
      setAllStudents(allStudentsRes.items);
      setAttendanceRecords(studentsRes.items.map(s => ({ student_id: s.id, status: 'present' as AttendanceStatus })));
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!classData) return;
    setForm({ class_name: classData.class_name, course_code: classData.course_code, teacher_name: classData.teacher_name, schedule: classData.schedule || '', academic_period: classData.academic_period, room_number: classData.room_number || '' });
    setShowEditModal(true);
  };
  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_class(id, form);
      setClassData(updated);
      setShowEditModal(false);
      setToast('Class updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEnroll = async () => {
    if (!id || !selectedStudentId) return;
    setSaving(true);
    try {
      await enroll_student_in_class(id, selectedStudentId);
      loadData();
      setShowEnrollModal(false);
      setSelectedStudentId('');
      setToast('Student enrolled successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUnenroll = async (studentId: string) => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to unenroll this student?')) return;
    try {
      await unenroll_student_from_class(id, studentId);
      setEnrolledStudents(prev => prev.filter(s => s.id !== studentId));
      setToast('Student unenrolled successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const openAttendance = () => {
    setAttendanceRecords(enrolledStudents.map(s => ({ student_id: s.id, status: 'present' as AttendanceStatus })));
    setShowAttendanceModal(true);
  };
  const handleAttendanceSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await create_bulk_attendance({ class_id: id, date: attendanceDate, records: attendanceRecords });
      setShowAttendanceModal(false);
      setToast('Attendance recorded successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const updateAttendanceStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(prev => prev.map(r => r.student_id === studentId ? { ...r, status } : r));
  };
  const getStatusPill = (status: string) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : status === 'graduated' ? 'pill-blue' : 'pill-orange';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const studentColumns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'grade_level', header: 'Grade', render: v => `Grade ${v}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn view" onClick={() => navigate(`/students/${row.id}`)}>👁</button>
        <button className="icon-btn delete" onClick={() => handleUnenroll(row.id)}>🗑</button>
      </div>
    )}
  ];
  const availableStudents = allStudents.filter(s => !enrolledStudents.find(e => e.id === s.id));
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!classData) return <div className="empty-state"><p>Class not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="detail-title" style={{ marginTop: '0.5rem' }}>{classData.class_name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openAttendance}>Take Attendance</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit Class</button>
        </div>
      </div>
      <div className="detail-card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Course Code</div><div className="detail-value">{classData.course_code}</div></div>
          <div className="detail-item"><div className="detail-label">Teacher</div><div className="detail-value">{classData.teacher_name}</div></div>
          <div className="detail-item"><div className="detail-label">Schedule</div><div className="detail-value">{classData.schedule || '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Room</div><div className="detail-value">{classData.room_number || '—'}</div></div>
          <div className="detail-item"><div className="detail-label">Academic Period</div><div className="detail-value">{classData.academic_period}</div></div>
          <div className="detail-item"><div className="detail-label">Enrolled Students</div><div className="detail-value">{classData.enrollment_count}</div></div>
        </div>
      </div>
      <div className="page-header" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title">Enrolled Students</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowEnrollModal(true)}>+ Enroll Student</button>
      </div>
      <div className="table-container">
        <DataTable<StudentResponse> data={enrolledStudents} columns={studentColumns} emptyMessage="No students enrolled" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Class Name</label>
                <input type="text" className="form-input" value={form.class_name || ''} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Course Code</label>
                <input type="text" className="form-input" value={form.course_code || ''} onChange={e => setForm(f => ({ ...f, course_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Teacher Name</label>
                <input type="text" className="form-input" value={form.teacher_name || ''} onChange={e => setForm(f => ({ ...f, teacher_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Academic Period</label>
                <input type="text" className="form-input" value={form.academic_period || ''} onChange={e => setForm(f => ({ ...f, academic_period: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Schedule</label>
                <input type="text" className="form-input" value={form.schedule || ''} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Room Number</label>
                <input type="text" className="form-input" value={form.room_number || ''} onChange={e => setForm(f => ({ ...f, room_number: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Student</label>
                <select className="form-select" value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
                  <option value="">Choose a student...</option>
                  {availableStudents.map(s => <option key={s.id} value={s.id}>{s.full_name} ({s.student_number})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={saving || !selectedStudentId}>{saving ? 'Enrolling...' : 'Enroll'}</button>
            </div>
          </div>
        </div>
      )}
      {showAttendanceModal && (
        <div className="modal-overlay" onClick={() => setShowAttendanceModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Take Attendance</h2>
              <button className="modal-close" onClick={() => setShowAttendanceModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Date</label>
                <input type="date" className="form-input" value={attendanceDate} onChange={e => setAttendanceDate(e.target.value)} />
              </div>
              <div className="bulk-attendance-list">
                {enrolledStudents.map(student => {
                  const record = attendanceRecords.find(r => r.student_id === student.id);
                  return (
                    <div key={student.id} className="bulk-attendance-row">
                      <span className="bulk-student-name">{student.full_name}</span>
                      <select className="form-select bulk-status-select" value={record?.status || 'present'} onChange={e => updateAttendanceStatus(student.id, e.target.value as AttendanceStatus)}>
                        {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAttendanceModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAttendanceSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save Attendance'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}