import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course, update_course, list_course_enrollments, enroll_student, remove_enrollment, list_students } from '../api-client';
import type { CourseResponse, CourseUpdateRequest, EnrollmentResponse, StudentResponse, CourseStatus, Semester } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [form, setForm] = useState<CourseUpdateRequest>({});
  const [selectedStudent, setSelectedStudent] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [courseData, enrollData, studentsData] = await Promise.all([
        get_course(id),
        list_course_enrollments(id, 1, 100),
        list_students({ status: 'active', page_size: 100 })
      ]);
      setCourse(courseData);
      setEnrollments(enrollData.items);
      setStudents(studentsData.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!course) return;
    setForm({
      name: course.name, description: course.description, department: course.department,
      instructor_name: course.instructor_name, semester: course.semester, year: course.year,
      credits: course.credits, max_students: course.max_students, status: course.status
    });
    setEditModalOpen(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_course(id, form);
      setToast('Course updated successfully');
      setEditModalOpen(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !selectedStudent) return;
    setSaving(true);
    try {
      await enroll_student(id, { student_id: selectedStudent });
      setToast('Student enrolled successfully');
      setEnrollModalOpen(false);
      setSelectedStudent('');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleRemoveEnrollment = async (enrollmentId: string) => {
    if (!window.confirm('Remove this student from the course?')) return;
    try {
      await remove_enrollment(enrollmentId);
      setToast('Enrollment removed');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: CourseStatus) => {
    const cls = status === 'active' ? 'pill-active' : status === 'inactive' ? 'pill-inactive' : 'pill-completed';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const enrolledIds = new Set(enrollments.map(e => e.student_id));
  const availableStudents = students.filter(s => !enrolledIds.has(s.id));
  const enrollmentColumns: Column<EnrollmentResponse>[] = [
    { key: 'student_number', header: 'Student ID', render: v => v || '-' },
    { key: 'student_name', header: 'Name', render: v => v || '-' },
    { key: 'attendance_percentage', header: 'Attendance', render: v => v !== undefined && v !== null ? <span className={`attendance-pct ${Number(v) >= 75 ? 'good' : 'bad'}`}>{Number(v).toFixed(1)}%</span> : '-' },
    { key: 'enrolled_at', header: 'Enrolled', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="icon-btn danger" title="Remove" onClick={() => handleRemoveEnrollment(row.id)}>🗑</button>
    )}
  ];
  if (loading) return <div className="card"><p>Loading...</p></div>;
  if (!course) return <div className="card"><p>Course not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{course.name}</h1>
          <p style={{ color: 'var(--gray-500)' }}>{course.course_code}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{course.department}</div></div>
          <div className="detail-item"><div className="detail-label">Instructor</div><div className="detail-value">{course.instructor_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Semester</div><div className="detail-value">{course.semester} {course.year}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(course.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Credits</div><div className="detail-value">{course.credits ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Enrollment</div><div className="detail-value">{course.enrolled_count ?? 0} / {course.max_students ?? '∞'}</div></div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{course.description || '-'}</div></div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
        <h2 className="section-title" style={{ margin: 0 }}>Enrolled Students</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setEnrollModalOpen(true)}>+ Enroll Student</button>
      </div>
      <DataTable<EnrollmentResponse> data={enrollments} columns={enrollmentColumns} emptyMessage="No students enrolled" />
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input type="text" className="form-input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Instructor</label>
                    <input type="text" className="form-input" value={form.instructor_name || ''} onChange={e => setForm(f => ({ ...f, instructor_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Semester</label>
                    <select className="form-select" value={form.semester || ''} onChange={e => setForm(f => ({ ...f, semester: e.target.value as Semester }))}>
                      {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Year</label>
                    <input type="number" className="form-input" value={form.year || ''} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))} min={2000} max={2100} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Credits</label>
                    <input type="number" className="form-input" value={form.credits || ''} onChange={e => setForm(f => ({ ...f, credits: e.target.value ? Number(e.target.value) : undefined }))} min={1} max={12} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Students</label>
                    <input type="number" className="form-input" value={form.max_students || ''} onChange={e => setForm(f => ({ ...f, max_students: e.target.value ? Number(e.target.value) : undefined }))} min={1} max={500} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as CourseStatus }))}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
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
              <button className="modal-close" onClick={() => setEnrollModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleEnroll}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Select Student</label>
                  <select className="form-select" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)} required>
                    <option value="">-- Select --</option>
                    {availableStudents.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name} ({s.student_id})</option>)}
                  </select>
                </div>
                {availableStudents.length === 0 && <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>No available students to enroll.</p>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEnrollModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !selectedStudent}>{saving ? 'Enrolling...' : 'Enroll'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}