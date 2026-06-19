import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, update_course, list_enrollments, create_enrollment, update_enrollment, delete_enrollment, list_students } from '../api-client';
import type { CourseResponse, CourseUpdate, EnrollmentResponse, EnrollmentCreate, EnrollmentUpdate, StudentResponse } from '../types';
import { COURSE_STATUS_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditCourse, setShowEditCourse] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showEditEnrollment, setShowEditEnrollment] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<EnrollmentResponse | null>(null);
  const [courseForm, setCourseForm] = useState<CourseUpdate>({});
  const [enrollForm, setEnrollForm] = useState<EnrollmentCreate>({ student_id: '', course_id: '' });
  const [enrollmentForm, setEnrollmentForm] = useState<EnrollmentUpdate>({});
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [courseData, enrollmentsData, studentsData] = await Promise.all([
        get_course(id),
        list_enrollments({ course_id: id }),
        list_students({ status: 'active', page_size: 100 })
      ]);
      setCourse(courseData);
      setEnrollments(enrollmentsData.items);
      setStudents(studentsData.items);
      setEnrollForm(f => ({ ...f, course_id: id }));
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const handleUpdateCourse = async () => {
    if (!id) return;
    try {
      await update_course(id, courseForm);
      showToast('Course updated', 'success');
      setShowEditCourse(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEnroll = async () => {
    try {
      await create_enrollment(enrollForm);
      showToast('Student enrolled', 'success');
      setShowEnrollModal(false);
      setEnrollForm({ student_id: '', course_id: id || '' });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdateEnrollment = async () => {
    if (!editingEnrollment) return;
    try {
      await update_enrollment(editingEnrollment.id, enrollmentForm);
      showToast('Enrollment updated', 'success');
      setShowEditEnrollment(false);
      setEditingEnrollment(null);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDeleteEnrollment = async (enrollmentId: string) => {
    if (!window.confirm('Remove this enrollment?')) return;
    try {
      await delete_enrollment(enrollmentId);
      showToast('Enrollment removed', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditEnrollment = (enrollment: EnrollmentResponse) => {
    setEditingEnrollment(enrollment);
    setEnrollmentForm({ status: enrollment.status, progress_percentage: enrollment.progress_percentage, grade: enrollment.grade });
    setShowEditEnrollment(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { draft: 'pill-gray', published: 'pill-green', archived: 'pill-orange' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getEnrollmentPill = (status: string) => {
    const colors: Record<string, string> = { enrolled: 'pill-blue', completed: 'pill-green', dropped: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const enrollmentColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'status', header: 'Status', render: v => getEnrollmentPill(String(v)) },
    { key: 'progress_percentage', header: 'Progress', render: v => (
      <div style={{ width: '80px' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'grade', header: 'Grade', render: v => v || '-' },
    { key: 'enrolled_at', header: 'Enrolled', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEditEnrollment(row)} title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDeleteEnrollment(row.id)} title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (!course) {
    return <div className="card">Course not found</div>;
  }
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/courses')} style={{ cursor: 'pointer' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        Back to Courses
      </a>
      <div className="detail-header">
        <div>
          <h1 className="page-title">{course.title}</h1>
          <p style={{ color: 'var(--gray-500)', marginTop: '0.25rem' }}>{course.code}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => { setCourseForm({ title: course.title, description: course.description, credits: course.credits, status: course.status, start_date: course.start_date, end_date: course.end_date, capacity: course.capacity }); setShowEditCourse(true); }}>Edit Course</button>
          <button className="btn btn-primary" onClick={() => setShowEnrollModal(true)}>Enroll Student</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Course Information</h3>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(course.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Credits</span><span className="detail-value">{course.credits}</span></div>
          <div className="detail-row"><span className="detail-label">Capacity</span><span className="detail-value">{course.capacity || 'Unlimited'}</span></div>
          <div className="detail-row"><span className="detail-label">Enrolled</span><span className="detail-value">{course.enrolled_count}</span></div>
          <div className="detail-row"><span className="detail-label">Available</span><span className="detail-value">{course.available_seats ?? 'N/A'}</span></div>
          <div className="detail-row"><span className="detail-label">Start Date</span><span className="detail-value">{course.start_date ? new Date(course.start_date).toLocaleDateString() : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">End Date</span><span className="detail-value">{course.end_date ? new Date(course.end_date).toLocaleDateString() : '-'}</span></div>
        </div>
        {course.description && (
          <div className="detail-section">
            <h3 className="detail-section-title">Description</h3>
            <p style={{ color: 'var(--gray-700)', fontSize: '0.875rem' }}>{course.description}</p>
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 className="detail-section-title">Enrolled Students ({enrollments.length})</h3>
        <DataTable data={enrollments} columns={enrollmentColumns} keyField="id" />
      </div>
      {showEditCourse && (
        <div className="modal-overlay" onClick={() => setShowEditCourse(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setShowEditCourse(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={courseForm.title || ''} onChange={e => setCourseForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={courseForm.description || ''} onChange={e => setCourseForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Credits</label>
                <input type="number" className="form-input" min="1" max="12" value={courseForm.credits || ''} onChange={e => setCourseForm(f => ({ ...f, credits: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={courseForm.status || ''} onChange={e => setCourseForm(f => ({ ...f, status: e.target.value as CourseUpdate['status'] }))}>
                  {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={courseForm.start_date || ''} onChange={e => setCourseForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={courseForm.end_date || ''} onChange={e => setCourseForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity</label>
                <input type="number" className="form-input" min="1" value={courseForm.capacity || ''} onChange={e => setCourseForm(f => ({ ...f, capacity: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditCourse(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateCourse}>Save</button>
            </div>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student <span className="required">*</span></label>
                <select className="form-select" value={enrollForm.student_id} onChange={e => setEnrollForm(f => ({ ...f, student_id: e.target.value }))}>
                  <option value="">Select a student</option>
                  {students.filter(s => !enrollments.some(e => e.student_id === s.id)).map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.email})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={!enrollForm.student_id}>Enroll</button>
            </div>
          </div>
        </div>
      )}
      {showEditEnrollment && editingEnrollment && (
        <div className="modal-overlay" onClick={() => setShowEditEnrollment(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Enrollment</h2>
              <button className="modal-close" onClick={() => setShowEditEnrollment(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={enrollmentForm.status || ''} onChange={e => setEnrollmentForm(f => ({ ...f, status: e.target.value as EnrollmentUpdate['status'] }))}>
                  {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={enrollmentForm.progress_percentage ?? ''} onChange={e => setEnrollmentForm(f => ({ ...f, progress_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade</label>
                <input type="text" className="form-input" maxLength={2} value={enrollmentForm.grade || ''} onChange={e => setEnrollmentForm(f => ({ ...f, grade: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditEnrollment(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateEnrollment}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}