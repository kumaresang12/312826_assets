import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_course, update_course, delete_course, list_course_enrollments, enroll_student, update_enrollment, delete_enrollment, list_students, bulk_create_attendance } from '../api-client';
import type { CourseResponse, CourseUpdate, EnrollmentResponse, EnrollmentUpdate, StudentResponse, BulkAttendanceRecord } from '../types';
import { COURSE_STATUS_OPTIONS, GRADE_OPTIONS, ENROLLMENT_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
const CourseDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [form, setForm] = useState<CourseUpdate>({});
  const [selectedEnrollment, setSelectedEnrollment] = useState<EnrollmentResponse | null>(null);
  const [enrollForm, setEnrollForm] = useState({ student_id: '' });
  const [gradeForm, setGradeForm] = useState<EnrollmentUpdate>({});
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, BulkAttendanceRecord>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [courseData, enrollmentsData, studentsData] = await Promise.all([
        get_course(id!),
        list_course_enrollments(id!, { page_size: 100 }),
        list_students({ page_size: 500 })
      ]);
      setCourse(courseData);
      setEnrollments(enrollmentsData.items);
      setStudents(studentsData.items);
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
    if (!course) return;
    setForm({
      name: course.name,
      description: course.description,
      instructor_name: course.instructor_name,
      credits: course.credits,
      max_students: course.max_students,
      status: course.status,
      start_date: course.start_date,
      end_date: course.end_date,
      schedule: course.schedule,
      room: course.room
    });
    setEditModalOpen(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_course(id!, form);
      setCourse(updated);
      setEditModalOpen(false);
      showToast('Course updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await delete_course(id!);
      showToast('Course deleted', 'success');
      navigate('/courses');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const enrolledStudentIds = new Set(enrollments.map(e => e.student_id));
  const availableStudents = students.filter(s => !enrolledStudentIds.has(s.id));
  const openEnrollModal = () => {
    setEnrollForm({ student_id: availableStudents[0]?.id || '' });
    setEnrollModalOpen(true);
  };
  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await enroll_student(id!, { student_id: enrollForm.student_id });
      showToast('Student enrolled successfully', 'success');
      setEnrollModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openGradeModal = (enrollment: EnrollmentResponse) => {
    setSelectedEnrollment(enrollment);
    setGradeForm({ grade: enrollment.grade, status: enrollment.status });
    setGradeModalOpen(true);
  };
  const handleGradeUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnrollment) return;
    setSaving(true);
    try {
      await update_enrollment(selectedEnrollment.id, gradeForm);
      showToast('Enrollment updated successfully', 'success');
      setGradeModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleRemoveEnrollment = async (enrollment: EnrollmentResponse) => {
    if (!window.confirm(`Remove ${enrollment.student_name} from this course?`)) return;
    try {
      await delete_enrollment(enrollment.id);
      showToast('Student removed from course', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openAttendanceModal = () => {
    const records: Record<string, BulkAttendanceRecord> = {};
    enrollments.forEach(e => {
      records[e.student_id] = { student_id: e.student_id, status: 'present' };
    });
    setAttendanceRecords(records);
    setAttendanceDate(new Date().toISOString().split('T')[0]);
    setAttendanceModalOpen(true);
  };
  const handleBulkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await bulk_create_attendance({
        course_id: id!,
        date: attendanceDate,
        records: Object.values(attendanceRecords)
      });
      showToast('Attendance recorded successfully', 'success');
      setAttendanceModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'green', completed: 'blue', cancelled: 'gray' };
    return <span className={`pill ${colors[status] || 'gray'}`}>{status}</span>;
  };
  const getGradePill = (grade: string) => {
    if (!grade) return <span className="pill gray">N/A</span>;
    const colors: Record<string, string> = { 'A': 'green', 'A-': 'green', 'B+': 'blue', 'B': 'blue', 'B-': 'blue', 'C+': 'yellow', 'C': 'yellow', 'C-': 'yellow', 'D+': 'orange', 'D': 'orange', 'F': 'red', 'W': 'gray', 'I': 'gray' };
    return <span className={`pill ${colors[grade] || 'gray'}`}>{grade}</span>;
  };
  const getEnrollmentStatusPill = (status: string) => {
    const colors: Record<string, string> = { enrolled: 'green', completed: 'blue', dropped: 'orange', withdrawn: 'gray' };
    return <span className={`pill ${colors[status] || 'gray'}`}>{status}</span>;
  };
  const enrollmentColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_number', header: 'ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'enrollment_date', header: 'Enrolled' },
    { key: 'grade', header: 'Grade', render: (v) => getGradePill(String(v || '')) },
    { key: 'status', header: 'Status', render: (v) => getEnrollmentStatusPill(String(v)) },
    { key: 'attendance_rate', header: 'Attendance', render: (v) => <span className={`attendance-rate ${Number(v) >= 0.9 ? 'high' : Number(v) >= 0.75 ? 'medium' : 'low'}`}>{((Number(v) || 0) * 100).toFixed(1)}%</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={(e) => { e.stopPropagation(); openGradeModal(row); }} title="Edit Grade">✏️</button>
        <button className="btn-icon danger" onClick={(e) => { e.stopPropagation(); handleRemoveEnrollment(row); }} title="Remove">🗑</button>
      </div>
    )}
  ];
  if (loading) {
    return (
      <div>
        <div className="loading-skeleton" style={{ width: '200px', height: '24px', marginBottom: '24px' }}></div>
        <div className="detail-grid">
          <div className="detail-section">
            <div className="loading-skeleton" style={{ width: '100%', height: '300px' }}></div>
          </div>
        </div>
      </div>
    );
  }
  if (!course) {
    return <div className="card">Course not found</div>;
  }
  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Courses</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">{course.name}</h1>
          <p className="page-subtitle">{course.course_code} • {course.department_name}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openAttendanceModal}>📋 Take Attendance</button>
          <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑 Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Course Information</h3>
          <div className="detail-item"><span className="detail-label">Name</span><span className="detail-value">{course.name}</span></div>
          <div className="detail-item"><span className="detail-label">Code</span><span className="detail-value">{course.course_code}</span></div>
          <div className="detail-item"><span className="detail-label">Department</span><span className="detail-value">{course.department_name}</span></div>
          <div className="detail-item"><span className="detail-label">Instructor</span><span className="detail-value">{course.instructor_name || 'N/A'}</span></div>
          <div className="detail-item"><span className="detail-label">Credits</span><span className="detail-value">{course.credits}</span></div>
          <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(course.status)}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Schedule & Enrollment</h3>
          <div className="detail-item"><span className="detail-label">Semester</span><span className="detail-value">{course.semester} {course.year}</span></div>
          <div className="detail-item"><span className="detail-label">Schedule</span><span className="detail-value">{course.schedule || 'N/A'}</span></div>
          <div className="detail-item"><span className="detail-label">Room</span><span className="detail-value">{course.room || 'N/A'}</span></div>
          <div className="detail-item"><span className="detail-label">Dates</span><span className="detail-value">{course.start_date || 'N/A'} - {course.end_date || 'N/A'}</span></div>
          <div className="detail-item"><span className="detail-label">Enrollment</span><span className="detail-value">{course.enrolled_count} / {course.max_students}</span></div>
          <div className="detail-item"><span className="detail-label">Avg Attendance</span><span className={`detail-value attendance-rate ${course.average_attendance_rate >= 0.9 ? 'high' : course.average_attendance_rate >= 0.75 ? 'medium' : 'low'}`}>{(course.average_attendance_rate * 100).toFixed(1)}%</span></div>
        </div>
        {course.description && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Description</h3>
            <p>{course.description}</p>
          </div>
        )}
      </div>
      <div style={{ marginTop: '32px' }}>
        <div className="card-header" style={{ marginBottom: '16px' }}>
          <h3 className="card-title">Enrolled Students ({enrollments.length})</h3>
          <button className="btn btn-primary" onClick={openEnrollModal} disabled={availableStudents.length === 0}>+ Enroll Student</button>
        </div>
        <DataTable<EnrollmentResponse> data={enrollments} columns={enrollmentColumns} emptyMessage="No students enrolled" />
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Instructor</label>
                    <input type="text" className="form-input" value={form.instructor_name || ''} onChange={e => setForm(f => ({ ...f, instructor_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as CourseUpdate['status'] }))}>
                      {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Credits</label>
                    <input type="number" className="form-input" min={1} max={6} value={form.credits || ''} onChange={e => setForm(f => ({ ...f, credits: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Students</label>
                    <input type="number" className="form-input" min={1} max={500} value={form.max_students || ''} onChange={e => setForm(f => ({ ...f, max_students: Number(e.target.value) }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input type="date" className="form-input" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input type="date" className="form-input" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Schedule</label>
                    <input type="text" className="form-input" value={form.schedule || ''} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room</label>
                    <input type="text" className="form-input" value={form.room || ''} onChange={e => setForm(f => ({ ...f, room: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {enrollModalOpen && (
        <div className="modal-overlay" onClick={() => setEnrollModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setEnrollModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleEnroll}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student <span className="required">*</span></label>
                  <select className="form-input" required value={enrollForm.student_id} onChange={e => setEnrollForm({ student_id: e.target.value })}>
                    <option value="">Select Student</option>
                    {availableStudents.map(s => <option key={s.id} value={s.id}>{s.full_name} ({s.student_number})</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEnrollModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Enrolling...' : 'Enroll'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {gradeModalOpen && selectedEnrollment && (
        <div className="modal-overlay" onClick={() => setGradeModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Enrollment - {selectedEnrollment.student_name}</h2>
              <button className="modal-close" onClick={() => setGradeModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleGradeUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Grade</label>
                  <select className="form-input" value={gradeForm.grade || ''} onChange={e => setGradeForm(f => ({ ...f, grade: e.target.value as EnrollmentUpdate['grade'] || undefined }))}>
                    <option value="">No Grade</option>
                    {GRADE_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={gradeForm.status || ''} onChange={e => setGradeForm(f => ({ ...f, status: e.target.value as EnrollmentUpdate['status'] }))}>
                    {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setGradeModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {attendanceModalOpen && (
        <div className="modal-overlay" onClick={() => setAttendanceModalOpen(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Take Attendance</h2>
              <button className="modal-close" onClick={() => setAttendanceModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleBulkAttendance}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input type="date" className="form-input" required value={attendanceDate} onChange={e => setAttendanceDate(e.target.value)} />
                </div>
                <table className="bulk-attendance-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollments.map(e => (
                      <tr key={e.student_id}>
                        <td>{e.student_name}</td>
                        <td>
                          <select className="inline-select" value={attendanceRecords[e.student_id]?.status || 'present'} onChange={ev => setAttendanceRecords(r => ({ ...r, [e.student_id]: { student_id: e.student_id, status: ev.target.value as BulkAttendanceRecord['status'] } }))}>
                            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAttendanceModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Attendance'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default CourseDetailPage;