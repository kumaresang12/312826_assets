import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, update_course, list_enrollments, list_students, create_enrollment } from '../api-client';
import type { Course, CourseUpdate, Enrollment, EnrollmentCreate, EnrollmentListParams, CourseStatus, Semester, Student, EnrollmentStatus } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<CourseUpdate>({});
  const [enrollForm, setEnrollForm] = useState<EnrollmentCreate>({
    student_id: '', course_id: '', status: 'enrolled', enrollment_date: '', grade: null
  });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [courseData, enrollmentsData, studentsData] = await Promise.all([
        get_course(id),
        list_enrollments({ course_id: id, page_size: 50 }),
        list_students({ page_size: 100 })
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
      name: course.name, description: course.description, department: course.department,
      credits: course.credits, semester: course.semester, year: course.year,
      instructor_name: course.instructor_name, max_enrollment: course.max_enrollment,
      status: course.status, schedule: course.schedule, location: course.location
    });
    setShowModal(true);
  };
  const openEnrollModal = () => {
    if (!id) return;
    setEnrollForm({ student_id: '', course_id: id, status: 'enrolled', enrollment_date: '', grade: null });
    setShowEnrollModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      await update_course(id, form);
      showToast('Course updated successfully', 'success');
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEnrollSubmit = async () => {
    try {
      await create_enrollment(enrollForm);
      showToast('Student enrolled successfully', 'success');
      setShowEnrollModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusColor = (status: string): string => {
    const colors: Record<string, string> = { enrolled: 'green', dropped: 'red', completed: 'blue' };
    return colors[status] || 'gray';
  };
  const enrollmentColumns: Column<Enrollment>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'status', header: 'Status', render: (v) => (
      <span className={`pill ${getStatusColor(String(v))}`}>{String(v)}</span>
    )},
    { key: 'enrollment_date', header: 'Enrolled Date' },
    { key: 'grade', header: 'Grade', render: (v) => v || '-' }
  ];
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!course) return <div className="card"><p>Course not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-group">
          <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
          <div>
            <h1 className="page-title">{course.course_code} - {course.name}</h1>
            <p className="page-subtitle">{course.department} • {course.semester} {course.year}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Course</button>
      </div>
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="detail-grid">
          <div className="detail-item">
            <p className="detail-label">Instructor</p>
            <p className="detail-value">{course.instructor_name}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Credits</p>
            <p className="detail-value">{course.credits}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Enrollment</p>
            <p className="detail-value">{course.current_enrollment} / {course.max_enrollment}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Status</p>
            <span className={`pill ${course.status === 'active' ? 'green' : course.status === 'completed' ? 'blue' : 'gray'}`}>
              {course.status}
            </span>
          </div>
          <div className="detail-item">
            <p className="detail-label">Schedule</p>
            <p className="detail-value">{course.schedule || '-'}</p>
          </div>
          <div className="detail-item">
            <p className="detail-label">Location</p>
            <p className="detail-value">{course.location || '-'}</p>
          </div>
        </div>
        {course.description && (
          <div style={{ marginTop: 20 }}>
            <p className="detail-label">Description</p>
            <p className="detail-value">{course.description}</p>
          </div>
        )}
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 className="section-title" style={{ marginBottom: 0 }}>Enrolled Students</h3>
          <button className="btn btn-secondary" onClick={openEnrollModal}>+ Enroll Student</button>
        </div>
        <DataTable data={enrollments} columns={enrollmentColumns} emptyMessage="No students enrolled" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={form.name || ''}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input type="text" className="form-input" value={form.department || ''}
                    onChange={(e) => setForm({ ...form, department: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor</label>
                  <input type="text" className="form-input" value={form.instructor_name || ''}
                    onChange={(e) => setForm({ ...form, instructor_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || ''}
                    onChange={(e) => setForm({ ...form, status: e.target.value as CourseStatus })}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Max Enrollment</label>
                  <input type="number" className="form-input" value={form.max_enrollment || ''}
                    onChange={(e) => setForm({ ...form, max_enrollment: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Student</label>
                <select className="form-input" value={enrollForm.student_id}
                  onChange={(e) => setEnrollForm({ ...enrollForm, student_id: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={enrollForm.status}
                    onChange={(e) => setEnrollForm({ ...enrollForm, status: e.target.value as EnrollmentStatus })}>
                    {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Enrollment Date</label>
                  <input type="date" className="form-input" value={enrollForm.enrollment_date}
                    onChange={(e) => setEnrollForm({ ...enrollForm, enrollment_date: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnrollSubmit}>Enroll</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}