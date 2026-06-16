import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, update_course, list_enrollments, create_enrollment, delete_enrollment, list_students, create_bulk_attendance } from '../api-client';
import type { CourseResponse, CourseUpdate, EnrollmentResponse, StudentResponse, CourseStatus, Semester, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [allStudents, setAllStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [enrollModal, setEnrollModal] = useState(false);
  const [bulkModal, setBulkModal] = useState(false);
  const [form, setForm] = useState<CourseUpdate>({});
  const [selectedStudent, setSelectedStudent] = useState('');
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split('T')[0]);
  const [bulkRecords, setBulkRecords] = useState<BulkAttendanceRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [courseData, enrollmentData, studentsData] = await Promise.all([get_course(id), list_enrollments({ course_id: id, page_size: 100 }), list_students({ status: 'active', page_size: 200 })]);
      setCourse(courseData);
      setEnrollments(enrollmentData.items);
      setAllStudents(studentsData.items);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!course) return;
    setForm({ course_name: course.course_name, department: course.department, semester: course.semester, year: course.year, instructor_name: course.instructor_name, schedule: course.schedule, room: course.room, max_capacity: course.max_capacity, status: course.status });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_course(id, form);
      showToast('success', 'Course updated');
      setEditModal(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEnroll = async () => {
    if (!id || !selectedStudent) return;
    setSubmitting(true);
    try {
      await create_enrollment({ student_id: selectedStudent, course_id: id });
      showToast('success', 'Student enrolled');
      setEnrollModal(false);
      setSelectedStudent('');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUnenroll = async (enrollment: EnrollmentResponse) => {
    if (!window.confirm(`Remove ${enrollment.student_name} from this course?`)) return;
    try {
      await delete_enrollment(enrollment.id);
      showToast('success', 'Student removed');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const openBulkModal = () => {
    const records = enrollments.filter(e => e.status === 'enrolled').map(e => ({ student_id: e.student_id, status: 'present' as AttendanceStatus, notes: null }));
    setBulkRecords(records);
    setBulkDate(new Date().toISOString().split('T')[0]);
    setBulkModal(true);
  };
  const handleBulkSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await create_bulk_attendance({ course_id: id, attendance_date: bulkDate, records: bulkRecords });
      showToast('success', 'Attendance recorded');
      setBulkModal(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const updateBulkStatus = (studentId: string, status: AttendanceStatus) => {
    setBulkRecords(prev => prev.map(r => r.student_id === studentId ? { ...r, status } : r));
  };
  const getStatusPill = (status: string) => {
    const cls = status === 'active' ? 'pill-success' : status === 'inactive' ? 'pill-gray' : 'pill-info';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getEnrollmentStatusPill = (status: string) => {
    const cls = status === 'enrolled' ? 'pill-success' : status === 'dropped' ? 'pill-danger' : 'pill-info';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const enrollmentColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'status', header: 'Status', render: (_, r) => getEnrollmentStatusPill(r.status) },
    { key: 'enrollment_date', header: 'Enrolled On' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => navigate(`/students/${r.student_id}`)} title="View Student"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="btn-icon danger" onClick={() => handleUnenroll(r)} title="Remove"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  const enrolledStudentIds = new Set(enrollments.map(e => e.student_id));
  const availableStudents = allStudents.filter(s => !enrolledStudentIds.has(s.id));
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!course) return <div className="card">Course not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-info">
          <h1>{course.course_code} - {course.course_name}</h1>
          <p>{course.department} • {course.semester} {course.year} • Instructor: {course.instructor_name}</p>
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
        <div className="detail-item"><div className="detail-item-label">Status</div><div className="detail-item-value">{getStatusPill(course.status)}</div></div>
        <div className="detail-item"><div className="detail-item-label">Enrolled</div><div className="detail-item-value">{course.enrolled_count} / {course.max_capacity}</div></div>
        <div className="detail-item"><div className="detail-item-label">Schedule</div><div className="detail-item-value">{course.schedule || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Room</div><div className="detail-item-value">{course.room || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Created</div><div className="detail-item-value">{new Date(course.created_at).toLocaleDateString()}</div></div>
        <div className="detail-item"><div className="detail-item-label">Updated</div><div className="detail-item-value">{new Date(course.updated_at).toLocaleDateString()}</div></div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 className="section-title" style={{ margin: 0 }}>Enrolled Students ({enrollments.filter(e => e.status === 'enrolled').length})</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={openBulkModal}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              Take Attendance
            </button>
            <button className="btn btn-primary" onClick={() => setEnrollModal(true)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Enroll Student
            </button>
          </div>
        </div>
        <DataTable data={enrollments} columns={enrollmentColumns} keyExtractor={r => r.id} />
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Course</h3>
              <button className="btn-icon" onClick={() => setEditModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Course Name</label><input type="text" className="form-input" value={form.course_name || ''} onChange={e => setForm({ ...form, course_name: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Department</label><input type="text" className="form-input" value={form.department || ''} onChange={e => setForm({ ...form, department: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Instructor</label><input type="text" className="form-input" value={form.instructor_name || ''} onChange={e => setForm({ ...form, instructor_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Semester</label><select className="form-input" value={form.semester || 'fall'} onChange={e => setForm({ ...form, semester: e.target.value as Semester })}>{SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Year</label><input type="number" className="form-input" value={form.year || new Date().getFullYear()} onChange={e => setForm({ ...form, year: Number(e.target.value) })} min="2020" max="2100" /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Schedule</label><input type="text" className="form-input" value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">Room</label><input type="text" className="form-input" value={form.room || ''} onChange={e => setForm({ ...form, room: e.target.value || null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Max Capacity</label><input type="number" className="form-input" value={form.max_capacity || 30} onChange={e => setForm({ ...form, max_capacity: Number(e.target.value) })} min="1" /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as CourseStatus })}>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {enrollModal && (
        <div className="modal-overlay" onClick={() => setEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Enroll Student</h3>
              <button className="btn-icon" onClick={() => setEnrollModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Student</label>
                <select className="form-input" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}>
                  <option value="">Choose a student...</option>
                  {availableStudents.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.student_id})</option>)}
                </select>
              </div>
              {availableStudents.length === 0 && <p style={{ color: 'var(--color-text-muted)' }}>All active students are already enrolled in this course.</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={submitting || !selectedStudent}>{submitting ? 'Enrolling...' : 'Enroll'}</button>
            </div>
          </div>
        </div>
      )}
      {bulkModal && (
        <div className="modal-overlay" onClick={() => setBulkModal(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Take Attendance</h3>
              <button className="btn-icon" onClick={() => setBulkModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Date</label>
                <input type="date" className="form-input" value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
              </div>
              {bulkRecords.length === 0 ? <p style={{ color: 'var(--color-text-muted)' }}>No enrolled students to record attendance for.</p> : (
                <table className="bulk-table">
                  <thead><tr><th>Student</th><th>Status</th></tr></thead>
                  <tbody>
                    {bulkRecords.map(r => {
                      const enrollment = enrollments.find(e => e.student_id === r.student_id);
                      return (
                        <tr key={r.student_id}>
                          <td>{enrollment?.student_name || '-'}</td>
                          <td>
                            <select value={r.status} onChange={e => updateBulkStatus(r.student_id, e.target.value as AttendanceStatus)}>
                              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit} disabled={submitting || bulkRecords.length === 0}>{submitting ? 'Recording...' : 'Record Attendance'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}