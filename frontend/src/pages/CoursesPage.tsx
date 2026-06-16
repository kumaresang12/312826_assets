import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { Course, CourseCreate, CourseUpdate, CourseListParams, CourseStatus, Semester } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<CourseCreate>({
    course_code: '', name: '', description: null, department: '', credits: 3,
    semester: 'fall', year: new Date().getFullYear(), instructor_name: '',
    max_enrollment: 30, status: 'active', schedule: null, location: null
  });
  const loadCourses = async (params: CourseListParams) => {
    setLoading(true);
    try {
      const data = await list_courses(params);
      setCourses(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadCourses(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleDepartmentFilter = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, department: value || undefined, page: 1 }));
    }, 300));
  };
  const openCreateModal = () => {
    setEditingCourse(null);
    setForm({
      course_code: '', name: '', description: null, department: '', credits: 3,
      semester: 'fall', year: new Date().getFullYear(), instructor_name: '',
      max_enrollment: 30, status: 'active', schedule: null, location: null
    });
    setShowModal(true);
  };
  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    setForm({
      course_code: course.course_code, name: course.name, description: course.description,
      department: course.department, credits: course.credits, semester: course.semester,
      year: course.year, instructor_name: course.instructor_name,
      max_enrollment: course.max_enrollment, status: course.status,
      schedule: course.schedule, location: course.location
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingCourse) {
        const updateData: CourseUpdate = {
          name: form.name, description: form.description, department: form.department,
          credits: form.credits, semester: form.semester, year: form.year,
          instructor_name: form.instructor_name, max_enrollment: form.max_enrollment,
          status: form.status, schedule: form.schedule, location: form.location
        };
        await update_course(editingCourse.id, updateData);
        showToast('Course updated successfully', 'success');
      } else {
        await create_course(form);
        showToast('Course created successfully', 'success');
      }
      setShowModal(false);
      loadCourses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await delete_course(id);
      showToast('Course deleted successfully', 'success');
      loadCourses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusColor = (status: CourseStatus): string => {
    const colors: Record<CourseStatus, string> = { active: 'green', inactive: 'gray', completed: 'blue' };
    return colors[status];
  };
  const columns: Column<Course>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'instructor_name', header: 'Instructor' },
    { key: 'semester', header: 'Semester', render: (v) => <span className="pill cyan">{String(v)}</span> },
    { key: 'year', header: 'Year' },
    { key: 'current_enrollment', header: 'Enrolled', render: (v, row) => `${v}/${row.max_enrollment}` },
    { key: 'status', header: 'Status', render: (v) => (
      <span className={`pill ${getStatusColor(v as CourseStatus)}`}>{String(v)}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">{total} courses total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input type="text" className="search-input" placeholder="Search courses..."
            onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <input type="text" className="filter-input" placeholder="Department..."
          onChange={(e) => handleDepartmentFilter(e.target.value)} />
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, semester: e.target.value as Semester || undefined, page: 1 }))}>
          <option value="">All Semesters</option>
          {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select"
          onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as CourseStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={courses} columns={columns} loading={loading}
          onRowClick={(row) => navigate(`/courses/${row.id}`)} emptyMessage="No courses found" />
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
              <h2 className="modal-title">{editingCourse ? 'Edit Course' : 'Add Course'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Course Code</label>
                  <input type="text" className="form-input" value={form.course_code}
                    onChange={(e) => setForm({ ...form, course_code: e.target.value })} disabled={!!editingCourse} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Department</label>
                  <input type="text" className="form-input" value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Credits</label>
                  <input type="number" className="form-input" min={1} max={12} value={form.credits}
                    onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Semester</label>
                  <select className="form-input" value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value as Semester })}>
                    {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Year</label>
                  <input type="number" className="form-input" min={2020} max={2030} value={form.year}
                    onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Instructor Name</label>
                  <input type="text" className="form-input" value={form.instructor_name}
                    onChange={(e) => setForm({ ...form, instructor_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Max Enrollment</label>
                  <input type="number" className="form-input" min={1} value={form.max_enrollment}
                    onChange={(e) => setForm({ ...form, max_enrollment: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-input" value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as CourseStatus })}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input type="text" className="form-input" value={form.location || ''}
                    onChange={(e) => setForm({ ...form, location: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Schedule</label>
                <input type="text" className="form-input" value={form.schedule || ''}
                  placeholder="e.g., Mon/Wed 10:00 AM - 11:30 AM"
                  onChange={(e) => setForm({ ...form, schedule: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editingCourse ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}