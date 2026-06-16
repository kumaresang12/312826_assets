import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, update_course, list_course_enrollments, enroll_student, remove_enrollment, list_students, bulk_record_attendance } from '../api-client';
import type { CourseResponse, CourseUpdate, EnrollmentResponse, StudentResponse, CourseStatus, Semester, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [form, setForm] = useState<CourseUpdate>({});
  const [selectedStudent, setSelectedStudent] = useState('');
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split('T')[0]);
  const [bulkRecords, setBulkRecords] = useState<Record<string, BulkAttendanceRecord>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    if (!id) return;
    try {
      const [c, e, s] = await Promise.all([
        get_course(id),
        list_course_enrollments(id, { page_size: 100 }),
        list_students({ page_size: 100, status: 'active' })
      ]);
      setCourse(c);
      setEnrollments(e.items);
      setStudents(s.items);
      const recs: Record<string, BulkAttendanceRecord> = {};
      e.items.forEach(en => { recs[en.student_id] = { student_id: en.student_id, status: 'present' }; });
      setBulkRecords(recs);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!course) return;
    setForm({
      course_name: course.course_name,
      description: course.description,
      department: course.department,
      credits: course.credits,
      semester: course.semester,
      year: course.year,
      instructor_name: course.instructor_name,
      max_students: course.max_students,
      status: course.status
    });
    setShowEditModal(true);
  };
  const handleUpdateCourse = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_course(id, form);
      setCourse(updated);
      showToast('Course updated', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleEnroll = async () => {
    if (!id || !selectedStudent) return;
    setSaving(true);
    try {
      await enroll_student(id, { student_id: selectedStudent });
      showToast('Student enrolled', 'success');
      setShowEnrollModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleRemoveEnrollment = async (enrollmentId: string) => {
    if (!window.confirm('Remove this enrollment?')) return;
    try {
      await remove_enrollment(enrollmentId);
      showToast('Enrollment removed', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleBulkStatusChange = (studentId: string, status: AttendanceStatus) => {
    setBulkRecords(prev => ({ ...prev, [studentId]: { ...prev[studentId], status } }));
  };
  const handleBulkSubmit = async () => {
    if (!id || enrollments.length === 0) return;
    setSaving(true);
    try {
      await bulk_record_attendance({
        course_id: id,
        attendance_date: bulkDate,
        records: Object.values(bulkRecords)
      });
      showToast('Attendance recorded', 'success');
      setShowBulkModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const enrolledIds = enrollments.map(e => e.student_id);
  const availableStudents = students.filter(s => !enrolledIds.includes(s.id));
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!course) return <div className="card"><p>Course not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/courses')}>← Back</button>
          <h1 className="detail-title" style={{ marginTop: '12px' }}>{course.course_name}</h1>
          <p className="detail-subtitle">{course.course_code} • {course.department}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => setShowBulkModal(true)}>✅ Take Attendance</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Course</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="section-title">Course Information</h3>
          <div className="detail-row"><span className="detail-label">Instructor</span><span className="detail-value">{course.instructor_name}</span></div>
          <div className="detail-row"><span className="detail-label">Semester</span><span className="detail-value">{course.semester} {course.year}</span></div>
          <div className="detail-row"><span className="detail-label">Credits</span><span className="detail-value">{course.credits}</span></div>
          <div className="detail-row"><span className="detail-label">Max Students</span><span className="detail-value">{course.max_students}</span></div>
          <div className="detail-row"><span className="detail-label">Enrolled</span><span className="detail-value">{course.enrolled_count}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${course.status}`}>{course.status}</span></div>
          {course.description && <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{course.description}</span></div>}
        </div>
        <div className="detail-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 className="section-title" style={{ marginBottom: 0, paddingBottom: 0, border: 'none' }}>Enrolled Students</h3>
            <button className="btn btn-sm btn-primary" onClick={() => { setSelectedStudent(''); setShowEnrollModal(true); }}>+ Enroll</button>
          </div>
          {enrollments.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No students enrolled</p>
          ) : (
            <table className="table" style={{ margin: '-12px' }}>
              <thead>
                <tr><th>ID</th><th>Name</th><th>Enrolled</th><th></th></tr>
              </thead>
              <tbody>
                {enrollments.map(e => (
                  <tr key={e.id}>
                    <td>{e.student_code}</td>
                    <td>{e.student_name}</td>
                    <td>{new Date(e.enrolled_at).toLocaleDateString()}</td>
                    <td><button className="btn-icon danger" onClick={() => handleRemoveEnrollment(e.id)}>🗑️</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Course Name</label>
                  <input className="input" value={form.course_name || ''} onChange={e => setForm({ ...form, course_name: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Description</label>
                  <input className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="input" value={form.department || ''} onChange={e => setForm({ ...form, department: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor</label>
                  <input className="input" value={form.instructor_name || ''} onChange={e => setForm({ ...form, instructor_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Credits</label>
                  <input className="input" type="number" min={1} max={6} value={form.credits || 3} onChange={e => setForm({ ...form, credits: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Students</label>
                  <input className="input" type="number" min={1} value={form.max_students || 50} onChange={e => setForm({ ...form, max_students: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <select className="select" value={form.semester || ''} onChange={e => setForm({ ...form, semester: e.target.value as Semester })}>
                    {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input className="input" type="number" min={2020} max={2030} value={form.year || new Date().getFullYear()} onChange={e => setForm({ ...form, year: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as CourseStatus })}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateCourse} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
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
                <label className="form-label">Select Student</label>
                <select className="select" style={{ width: '100%' }} value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}>
                  <option value="">-- Select --</option>
                  {availableStudents.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.student_id})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={saving || !selectedStudent}>{saving ? 'Enrolling...' : 'Enroll'}</button>
            </div>
          </div>
        </div>
      )}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Take Attendance</h2>
              <button className="modal-close" onClick={() => setShowBulkModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="input" type="date" value={bulkDate} onChange={e => setBulkDate(e.target.value)} />
              </div>
              {enrollments.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', marginTop: '16px' }}>No students enrolled in this course.</p>
              ) : (
                <table className="bulk-table">
                  <thead><tr><th>ID</th><th>Name</th><th>Status</th></tr></thead>
                  <tbody>
                    {enrollments.map(e => (
                      <tr key={e.student_id}>
                        <td>{e.student_code}</td>
                        <td>{e.student_name}</td>
                        <td>
                          <select className="select" style={{ minWidth: '100px' }} value={bulkRecords[e.student_id]?.status || 'present'} onChange={ev => handleBulkStatusChange(e.student_id, ev.target.value as AttendanceStatus)}>
                            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit} disabled={saving || enrollments.length === 0}>{saving ? 'Recording...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}