import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, update_course, list_course_enrollments, enroll_student, unenroll_student, list_students } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CourseResponse, CourseUpdateRequest, EnrollmentResponse, StudentResponse, CourseStatus, Semester } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS } from '../types';

function getStatusPill(status: CourseStatus) {
  const colors: Record<CourseStatus, string> = { active: 'green', inactive: 'gray', completed: 'blue' };
  return <span className={`pill pill-${colors[status]}`}>{status}</span>;
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [form, setForm] = useState<CourseUpdateRequest>({});
  const [selectedStudent, setSelectedStudent] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);

  const loadCourse = useCallback(async () => {
    if (!id) return;
    try {
      const [c, e] = await Promise.all([get_course(id), list_course_enrollments(id, { page_size: 100 })]);
      setCourse(c);
      setEnrollments(e.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { loadCourse(); }, [loadCourse]);

  const loadStudents = async () => {
    try {
      const res = await list_students({ status: 'active', page_size: 100 });
      setStudents(res.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };

  const showToast = (msg: string, type: string) => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const openEdit = () => {
    if (!course) return;
    setForm({
      name: course.name,
      description: course.description,
      department: course.department,
      semester: course.semester,
      year: course.year,
      instructor_name: course.instructor_name,
      max_capacity: course.max_capacity,
      status: course.status
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const res = await update_course(id, form);
      setCourse(res);
      showToast('Course updated', 'success');
      setShowEditModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const openEnroll = async () => {
    await loadStudents();
    setSelectedStudent('');
    setShowEnrollModal(true);
  };

  const handleEnroll = async () => {
    if (!id || !selectedStudent) return;
    setSaving(true);
    try {
      await enroll_student(id, { student_id: selectedStudent });
      showToast('Student enrolled', 'success');
      setShowEnrollModal(false);
      loadCourse();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const handleUnenroll = async (enrollmentId: string) => {
    if (!window.confirm('Unenroll this student?')) return;
    try {
      await unenroll_student(enrollmentId);
      showToast('Student unenrolled', 'success');
      loadCourse();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };

  const enrollmentColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_id_number', header: 'Student ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'enrolled_at', header: 'Enrolled At', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <button className="btn btn-danger btn-sm" onClick={() => handleUnenroll(r.id)}>Unenroll</button>
    )}
  ];

  const availableStudents = students.filter(s => !enrollments.some(e => e.student_id === s.id));

  if (loading) return <div className="card"><div className="card-body"><div className="skeleton" style={{ height: 200 }} /></div></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!course) return null;

  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Courses</button>
      <div className="page-header">
        <h2 className="page-title">{course.course_code} - {course.name}</h2>
        <button className="btn btn-primary" onClick={openEdit}>Edit Course</button>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Course Code</div><div className="detail-value">{course.course_code}</div></div>
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{course.name}</div></div>
            <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{course.department}</div></div>
            <div className="detail-item"><div className="detail-label">Semester</div><div className="detail-value">{course.semester} {course.year}</div></div>
            <div className="detail-item"><div className="detail-label">Instructor</div><div className="detail-value">{course.instructor_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Capacity</div><div className="detail-value">{course.enrolled_count}/{course.max_capacity}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(course.status)}</div></div>
            <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{course.description || '-'}</div></div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Enrolled Students ({enrollments.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={openEnroll}>+ Enroll Student</button>
        </div>
        <DataTable data={enrollments} columns={enrollmentColumns} keyExtractor={r => r.id} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Course</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor</label>
                  <input className="input" value={form.instructor_name || ''} onChange={e => setForm(f => ({ ...f, instructor_name: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <select className="select" value={form.semester || ''} onChange={e => setForm(f => ({ ...f, semester: e.target.value as Semester }))}>
                    {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input className="input" type="number" value={form.year || ''} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Max Capacity</label>
                  <input className="input" type="number" value={form.max_capacity || ''} onChange={e => setForm(f => ({ ...f, max_capacity: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as CourseStatus }))}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Enroll Student</h3>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select Student</label>
                <select className="select" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}>
                  <option value="">-- Select a student --</option>
                  {availableStudents.map(s => <option key={s.id} value={s.id}>{s.student_id_number} - {s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              {availableStudents.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No students available to enroll.</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={saving || !selectedStudent}>{saving ? 'Enrolling...' : 'Enroll'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}