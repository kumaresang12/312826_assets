import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreate, CourseUpdate, CourseListParams, CourseStatus, Semester } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreate>({
    course_code: '', course_name: '', department: '', semester: 'fall', year: new Date().getFullYear(), instructor_name: '', credits: 3, max_students: 50, status: 'active'
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: CourseListParams) => {
    setLoading(true);
    try {
      const res = await list_courses(params);
      setCourses(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (val: string) => {
    setSearch(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleDepartmentFilter = (val: string) => {
    setDepartmentFilter(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, department: val || undefined, page: 1 }));
    }, 300));
  };
  const handleSemesterFilter = (val: string) => {
    setSemesterFilter(val);
    setFilters(f => ({ ...f, semester: val as Semester || undefined, page: 1 }));
  };
  const handleStatusFilter = (val: string) => {
    setStatusFilter(val);
    setFilters(f => ({ ...f, status: val as CourseStatus || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setEditingCourse(null);
    setForm({
      course_code: '', course_name: '', department: '', semester: 'fall', year: new Date().getFullYear(), instructor_name: '', credits: 3, max_students: 50, status: 'active'
    });
    setShowModal(true);
  };
  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course);
    setForm({
      course_code: course.course_code,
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
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingCourse) {
        await update_course(editingCourse.id, form as CourseUpdate);
        showToast('Course updated successfully', 'success');
      } else {
        await create_course(form);
        showToast('Course created successfully', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await delete_course(id);
      showToast('Course deleted successfully', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'course_name', header: 'Course Name' },
    { key: 'department', header: 'Department' },
    { key: 'instructor_name', header: 'Instructor' },
    {
      key: 'semester', header: 'Semester',
      render: (_, row) => `${row.semester} ${row.year}`
    },
    { key: 'enrolled_count', header: 'Enrolled' },
    {
      key: 'status', header: 'Status',
      render: (val) => <span className={`pill ${val}`}>{String(val)}</span>
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => navigate(`/courses/${row.id}`)}>👁️</button>
          <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name or code..." value={search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input className="input" placeholder="Department..." value={departmentFilter} onChange={e => handleDepartmentFilter(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Semester</label>
          <select className="select" value={semesterFilter} onChange={e => handleSemesterFilter(e.target.value)}>
            <option value="">All Semesters</option>
            {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={statusFilter} onChange={e => handleStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable
        data={courses}
        columns={columns}
        loading={loading}
        emptyMessage="No courses found"
        emptyAction={<button className="btn btn-primary" onClick={openCreateModal}>+ Add Course</button>}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {courses.length} of {total} courses</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCourse ? 'Edit Course' : 'Add Course'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Course Code <span className="required">*</span></label>
                  <input className="input" value={form.course_code} onChange={e => setForm({ ...form, course_code: e.target.value })} disabled={!!editingCourse} />
                </div>
                <div className="form-group">
                  <label className="form-label">Course Name <span className="required">*</span></label>
                  <input className="input" value={form.course_name} onChange={e => setForm({ ...form, course_name: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Description</label>
                  <input className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department <span className="required">*</span></label>
                  <input className="input" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor <span className="required">*</span></label>
                  <input className="input" value={form.instructor_name} onChange={e => setForm({ ...form, instructor_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Credits</label>
                  <input className="input" type="number" min={1} max={6} value={form.credits} onChange={e => setForm({ ...form, credits: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Students</label>
                  <input className="input" type="number" min={1} value={form.max_students} onChange={e => setForm({ ...form, max_students: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Semester <span className="required">*</span></label>
                  <select className="select" value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value as Semester })}>
                    {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year <span className="required">*</span></label>
                  <input className="input" type="number" min={2020} max={2030} value={form.year} onChange={e => setForm({ ...form, year: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as CourseStatus })}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : editingCourse ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}