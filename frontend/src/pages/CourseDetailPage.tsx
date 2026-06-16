import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, update_course, delete_course, list_enrollments, create_enrollment, delete_enrollment, list_students } from '../api-client';
import type { CourseResponse, CourseUpdate, EnrollmentResponse, EnrollmentCreate, StudentResponse, Semester, CourseStatus, EnrollmentStatus } from '../types';
import { SEMESTER_OPTIONS, COURSE_STATUS_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [formData, setFormData] = useState<CourseUpdate>({});
  const [enrollData, setEnrollData] = useState<EnrollmentCreate>({ student_id: '', course_id: '', status: 'enrolled' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [courseData, enrollmentsData, studentsData] = await Promise.all([
          get_course(id),
          list_enrollments({ course_id: id, page_size: 100 }),
          list_students({ page_size: 100 }),
        ]);
        setCourse(courseData);
        setEnrollments(enrollmentsData.items);
        setStudents(studentsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!course) return;
    setFormData({
      course_name: course.course_name,
      description: course.description || '',
      credits: course.credits,
      semester: course.semester,
      academic_year: course.academic_year,
      instructor_name: course.instructor_name,
      max_capacity: course.max_capacity,
      schedule: course.schedule || '',
      location: course.location || '',
      status: course.status,
    });
    setEditModalOpen(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_course(id, formData);
      setCourse(updated);
      setEditModalOpen(false);
      setToast('Course updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !course) return;
    if (!window.confirm(`Delete course ${course.course_name}?`)) return;
    try {
      await delete_course(id);
      navigate('/courses');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEnrollModal = () => {
    if (!id) return;
    setEnrollData({ student_id: '', course_id: id, status: 'enrolled' });
    setEnrollModalOpen(true);
  };
  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_enrollment(enrollData);
      setEnrollments((prev) => [...prev, created]);
      setEnrollModalOpen(false);
      setToast('Student enrolled successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteEnrollment = async (enrollment: EnrollmentResponse) => {
    if (!window.confirm(`Remove ${enrollment.student_name} from this course?`)) return;
    try {
      await delete_enrollment(enrollment.id);
      setEnrollments((prev) => prev.filter((en) => en.id !== enrollment.id));
      setToast('Enrollment removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = { active: 'green', inactive: 'gray', completed: 'blue' };
    return classes[status] || 'gray';
  };
  const getEnrollmentPillClass = (status: string) => {
    const classes: Record<string, string> = { enrolled: 'green', withdrawn: 'gray', completed: 'blue' };
    return classes[status] || 'gray';
  };
  const enrollmentColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill ${getEnrollmentPillClass(String(val))}`}>{String(val)}</span> },
    { key: 'enrollment_date', header: 'Enrolled Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn delete" onClick={() => handleDeleteEnrollment(row)} title="Remove">🗑️</button>
        </div>
      ),
    },
  ];
  const enrolledStudentIds = new Set(enrollments.map((en) => en.student_id));
  const availableStudents = students.filter((s) => !enrolledStudentIds.has(s.id));
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!course) return <div className="error">Course not found</div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate(-1)}>← Back</a>
      <div className="page-header">
        <h1 className="page-title">{course.course_code} - {course.course_name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-section">
            <h3 className="detail-section-title">Course Information</h3>
            <div className="detail-item"><div className="detail-label">Course Code</div><div className="detail-value">{course.course_code}</div></div>
            <div className="detail-item"><div className="detail-label">Credits</div><div className="detail-value">{course.credits}</div></div>
            <div className="detail-item"><div className="detail-label">Semester</div><div className="detail-value">{course.semester} {course.academic_year}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPillClass(course.status)}`}>{course.status}</span></div></div>
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Instructor & Schedule</h3>
            <div className="detail-item"><div className="detail-label">Instructor</div><div className="detail-value">{course.instructor_name}</div></div>
            <div className="detail-item"><div className="detail-label">Schedule</div><div className="detail-value">{course.schedule || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Location</div><div className="detail-value">{course.location || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Capacity</div><div className="detail-value">{course.enrolled_count} / {course.max_capacity}</div></div>
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Description</h3>
            <div className="detail-value">{course.description || 'No description provided.'}</div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Enrolled Students ({enrollments.length})</h2>
          <button className="btn btn-primary btn-sm" onClick={openEnrollModal}>+ Enroll Student</button>
        </div>
        <DataTable data={enrollments} columns={enrollmentColumns} keyExtractor={(row) => row.id} />
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Course</h3>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Course Name</label>
                  <input type="text" className="form-input" value={formData.course_name || ''} onChange={(e) => setFormData((prev) => ({ ...prev, course_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Credits</label>
                  <input type="number" className="form-input" min={1} max={12} value={formData.credits || ''} onChange={(e) => setFormData((prev) => ({ ...prev, credits: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <select className="form-select" value={formData.semester || ''} onChange={(e) => setFormData((prev) => ({ ...prev, semester: e.target.value as Semester }))}>
                    {SEMESTER_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Academic Year</label>
                  <input type="text" className="form-input" value={formData.academic_year || ''} onChange={(e) => setFormData((prev) => ({ ...prev, academic_year: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor Name</label>
                  <input type="text" className="form-input" value={formData.instructor_name || ''} onChange={(e) => setFormData((prev) => ({ ...prev, instructor_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Capacity</label>
                  <input type="number" className="form-input" min={1} value={formData.max_capacity || ''} onChange={(e) => setFormData((prev) => ({ ...prev, max_capacity: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule</label>
                  <input type="text" className="form-input" value={formData.schedule || ''} onChange={(e) => setFormData((prev) => ({ ...prev, schedule: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input type="text" className="form-input" value={formData.location || ''} onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formData.status || ''} onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as CourseStatus }))}>
                    {COURSE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {enrollModalOpen && (
        <div className="modal-overlay" onClick={() => setEnrollModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Enroll Student</h3>
              <button className="modal-close" onClick={() => setEnrollModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleEnrollSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student <span className="required">*</span></label>
                  <select className="form-select" required value={enrollData.student_id} onChange={(e) => setEnrollData((prev) => ({ ...prev, student_id: e.target.value }))}>
                    <option value="">Select student</option>
                    {availableStudents.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={enrollData.status} onChange={(e) => setEnrollData((prev) => ({ ...prev, status: e.target.value as EnrollmentStatus }))}>
                    {ENROLLMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEnrollModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Enrolling...' : 'Enroll'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}