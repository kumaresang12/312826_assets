import { useState, useEffect } from 'react';
import { list_enrollments, list_students, list_courses, create_enrollment, update_enrollment, delete_enrollment } from '../api-client';
import type { Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, EnrollmentStatus, Student, Course } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<EnrollmentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<Enrollment | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<EnrollmentCreate>({
    student_id: '', course_id: '', status: 'enrolled', enrollment_date: '', grade: null
  });
  const loadEnrollments = async (params: EnrollmentListParams) => {
    setLoading(true);
    try {
      const data = await list_enrollments(params);
      setEnrollments(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadOptions = async () => {
    try {
      const [studentsData, coursesData] = await Promise.all([
        list_students({ page_size: 100 }),
        list_courses({ page_size: 100 })
      ]);
      setStudents(studentsData.items);
      setCourses(coursesData.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadOptions(); }, []);
  useEffect(() => { loadEnrollments(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setEditingEnrollment(null);
    setForm({ student_id: '', course_id: '', status: 'enrolled', enrollment_date: '', grade: null });
    setShowModal(true);
  };
  const openEditModal = (enrollment: Enrollment) => {
    setEditingEnrollment(enrollment);
    setForm({
      student_id: enrollment.student_id, course_id: enrollment.course_id,
      status: enrollment.status, enrollment_date: enrollment.enrollment_date, grade: enrollment.grade
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingEnrollment) {
        const updateData: EnrollmentUpdate = { status: form.status, grade: form.grade };
        await update_enrollment(editingEnrollment.id, updateData);
        showToast('Enrollment updated successfully', 'success');
      } else {
        await create_enrollment(form);
        showToast('Enrollment created successfully', 'success');
      }
      setShowModal(false);
      loadEnrollments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this enrollment?')) return;
    try {
      await delete_enrollment(id);
      showToast('Enrollment deleted successfully', 'success');
      loadEnrollments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusColor = (status: EnrollmentStatus): string => {
    const colors: Record<EnrollmentStatus, string> = { enrolled: 'green', dropped: 'red', completed: 'blue' };
    return colors[status];
  };
  const columns: Column<Enrollment>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'course_name', header: 'Course' },
    { key: 'status', header: 'Status', render: (v) => (
      <span className={`pill ${getStatusColor(v as EnrollmentStatus)}`}>{String(v)}</span>
    )},
    { key: 'enrollment_date', header: 'Enrolled Date' },
    { key: 'grade', header: 'Grade', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Enrollments</h1>
          <p className="page-subtitle">{total} enrollments total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Enrollment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Courses</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
        </select>
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as EnrollmentStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={enrollments} columns={columns} loading={loading} emptyMessage="No enrollments found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="pagination-btn" disabled={page >= totalPages}
                onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingEnrollment ? 'Edit Enrollment' : 'Add Enrollment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Student</label>
                <select className="form-input" value={form.student_id} disabled={!!editingEnrollment}
                  onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Course</label>
                <select className="form-input" value={form.course_id} disabled={!!editingEnrollment}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                  <option value="">Select course...</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as EnrollmentStatus })}>
                    {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Enrollment Date</label>
                  <input type="date" className="form-input" value={form.enrollment_date}
                    disabled={!!editingEnrollment}
                    onChange={(e) => setForm({ ...form, enrollment_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Grade</label>
                <input type="text" className="form-input" value={form.grade || ''} placeholder="e.g., A, B+, C"
                  onChange={(e) => setForm({ ...form, grade: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editingEnrollment ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}