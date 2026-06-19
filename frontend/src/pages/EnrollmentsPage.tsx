import { useState, useEffect } from 'react';
import { list_enrollments, create_enrollment, update_enrollment, delete_enrollment, list_students, list_courses } from '../api-client';
import type { EnrollmentResponse, EnrollmentCreate, EnrollmentUpdate, EnrollmentListParams, StudentResponse, CourseResponse } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<EnrollmentListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<EnrollmentResponse | null>(null);
  const [createForm, setCreateForm] = useState<EnrollmentCreate>({ student_id: '', course_id: '' });
  const [editForm, setEditForm] = useState<EnrollmentUpdate>({});
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadEnrollments = async (params: EnrollmentListParams) => {
    setLoading(true);
    try {
      const res = await list_enrollments(params);
      setEnrollments(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadStudentsAndCourses = async () => {
    try {
      const [studentsRes, coursesRes] = await Promise.all([
        list_students({ status: 'active', page_size: 100 }),
        list_courses({ status: 'published', page_size: 100 })
      ]);
      setStudents(studentsRes.items);
      setCourses(coursesRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    loadStudentsAndCourses();
  }, []);
  useEffect(() => {
    loadEnrollments(filters);
  }, [filters]);
  const handleCreate = async () => {
    try {
      await create_enrollment(createForm);
      showToast('Enrollment created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ student_id: '', course_id: '' });
      loadEnrollments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEdit = async () => {
    if (!editingEnrollment) return;
    try {
      await update_enrollment(editingEnrollment.id, editForm);
      showToast('Enrollment updated successfully', 'success');
      setShowEditModal(false);
      setEditingEnrollment(null);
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
  const openEditModal = (enrollment: EnrollmentResponse) => {
    setEditingEnrollment(enrollment);
    setEditForm({ status: enrollment.status, progress_percentage: enrollment.progress_percentage, grade: enrollment.grade });
    setShowEditModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { enrolled: 'pill-blue', completed: 'pill-green', dropped: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<EnrollmentResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'course_title', header: 'Course' },
    { key: 'course_code', header: 'Code' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'progress_percentage', header: 'Progress', render: v => (
      <div style={{ width: '80px' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'grade', header: 'Grade', render: v => v || '-' },
    { key: 'enrolled_at', header: 'Enrolled', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Enrollment</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.course_id || ''} onChange={e => setFilters(f => ({ ...f, course_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={enrollments} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Enrollment</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student <span className="required">*</span></label>
                <select className="form-select" value={createForm.student_id} onChange={e => setCreateForm(f => ({ ...f, student_id: e.target.value }))}>
                  <option value="">Select a student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.email})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Course <span className="required">*</span></label>
                <select className="form-select" value={createForm.course_id} onChange={e => setCreateForm(f => ({ ...f, course_id: e.target.value }))}>
                  <option value="">Select a course</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.title} ({c.code})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.student_id || !createForm.course_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingEnrollment && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Enrollment</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as EnrollmentUpdate['status'] }))}>
                  {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.progress_percentage ?? ''} onChange={e => setEditForm(f => ({ ...f, progress_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade</label>
                <input type="text" className="form-input" maxLength={2} value={editForm.grade || ''} onChange={e => setEditForm(f => ({ ...f, grade: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}