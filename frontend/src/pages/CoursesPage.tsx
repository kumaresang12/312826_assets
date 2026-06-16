import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, Semester } from '../types';
import { SEMESTER_OPTIONS } from '../types';
function CoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editCourse, setEditCourse] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreateRequest>({ course_code: '', name: '', department: '', semester: 'fall', academic_year: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadCourses = useCallback(async (params: CourseListParams) => {
    setLoading(true);
    try {
      const res = await list_courses(params);
      setCourses(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadCourses(filters); }, [filters, loadCourses]);
  const handleFilterChange = (key: keyof CourseListParams, value: string | undefined) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };
  const openCreateModal = () => {
    setEditCourse(null);
    setForm({ course_code: '', name: '', department: '', semester: 'fall', academic_year: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1) });
    setShowModal(true);
  };
  const openEditModal = (course: CourseResponse) => {
    setEditCourse(course);
    setForm({
      course_code: course.course_code,
      name: course.name,
      description: course.description || '',
      department: course.department,
      credits: course.credits || undefined,
      semester: course.semester,
      academic_year: course.academic_year,
      instructor_name: course.instructor_name || '',
      schedule: course.schedule || '',
      location: course.location || '',
      max_enrollment: course.max_enrollment || undefined
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editCourse) {
        const updateData: CourseUpdateRequest = {
          name: form.name,
          description: form.description,
          instructor_name: form.instructor_name,
          schedule: form.schedule,
          location: form.location,
          max_enrollment: form.max_enrollment
        };
        await update_course(editCourse.id, updateData);
        setToast({ message: 'Course updated successfully', type: 'success' });
      } else {
        await create_course(form);
        setToast({ message: 'Course created successfully', type: 'success' });
      }
      setShowModal(false);
      loadCourses(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (course: CourseResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${course.course_code} - ${course.name}?`)) return;
    try {
      await delete_course(course.id);
      setToast({ message: 'Course deleted successfully', type: 'success' });
      loadCourses(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'semester', header: 'Semester', render: v => <span className={`pill ${v}`}>{v}</span> },
    { key: 'academic_year', header: 'Year' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'current_enrollment', header: 'Enrolled', render: (v, row) => `${v || 0}${row.max_enrollment ? '/' + row.max_enrollment : ''}` },
    { key: 'average_attendance', header: 'Attendance', render: v => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn view" onClick={() => navigate(`/courses/${row.id}`)} title="View">👁️</button>
          <button className="action-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">Manage courses and class schedules</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Course code or name..." defaultValue={filters.search} onChange={e => handleFilterChange('search', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input type="text" className="input" placeholder="Filter by department..." defaultValue={filters.department} onChange={e => handleFilterChange('department', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Semester</label>
          <select className="select" value={filters.semester || ''} onChange={e => handleFilterChange('semester', e.target.value as Semester)}>
            <option value="">All Semesters</option>
            {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Academic Year</label>
          <input type="text" className="input" placeholder="e.g. 2024-2025" defaultValue={filters.academic_year} onChange={e => handleFilterChange('academic_year', e.target.value)} />
        </div>
      </div>
      <DataTable data={courses} columns={columns} onRowClick={row => navigate(`/courses/${row.id}`)} loading={loading} emptyMessage="No courses found" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {courses.length} of {total} courses</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editCourse ? 'Edit Course' : 'Add Course'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Course Code <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.course_code} onChange={e => setForm({ ...form, course_code: e.target.value })} disabled={!!editCourse} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} disabled={!!editCourse} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Credits</label>
                    <input type="number" className="form-input" min="1" max="12" value={form.credits || ''} onChange={e => setForm({ ...form, credits: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Semester <span className="required">*</span></label>
                    <select className="form-select" required value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value as Semester })} disabled={!!editCourse}>
                      {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Academic Year <span className="required">*</span></label>
                    <input type="text" className="form-input" required placeholder="2024-2025" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} disabled={!!editCourse} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Instructor</label>
                    <input type="text" className="form-input" value={form.instructor_name || ''} onChange={e => setForm({ ...form, instructor_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Schedule</label>
                    <input type="text" className="form-input" placeholder="MWF 10:00-11:00" value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input type="text" className="form-input" value={form.location || ''} onChange={e => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Enrollment</label>
                    <input type="number" className="form-input" min="1" value={form.max_enrollment || ''} onChange={e => setForm({ ...form, max_enrollment: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editCourse ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default CoursesPage;