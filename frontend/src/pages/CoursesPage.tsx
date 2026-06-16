import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreate, CourseUpdate, CourseListParams, Semester, CourseStatus } from '../types';
import { SEMESTER_OPTIONS, COURSE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function CoursesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as CourseStatus | null;
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editCourse, setEditCourse] = useState<CourseResponse | null>(null);
  const [formData, setFormData] = useState<CourseCreate>({
    course_code: '',
    course_name: '',
    description: '',
    credits: 3,
    semester: 'fall',
    academic_year: '',
    instructor_name: '',
    max_capacity: 30,
    schedule: '',
    location: '',
    status: 'active',
  });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadCourses = async (params: CourseListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_courses(params);
      setCourses(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCourses(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditCourse(null);
    setFormData({
      course_code: '',
      course_name: '',
      description: '',
      credits: 3,
      semester: 'fall',
      academic_year: '',
      instructor_name: '',
      max_capacity: 30,
      schedule: '',
      location: '',
      status: 'active',
    });
    setModalOpen(true);
  };
  const openEditModal = (course: CourseResponse) => {
    setEditCourse(course);
    setFormData({
      course_code: course.course_code,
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
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editCourse) {
        const updateData: CourseUpdate = { ...formData };
        const updated = await update_course(editCourse.id, updateData);
        setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        setToast('Course updated successfully');
      } else {
        const created = await create_course(formData);
        setCourses((prev) => [created, ...prev]);
        setToast('Course created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (course: CourseResponse) => {
    if (!window.confirm(`Delete course ${course.course_name}?`)) return;
    try {
      await delete_course(course.id);
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
      setToast('Course deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = {
      active: 'green',
      inactive: 'gray',
      completed: 'blue',
    };
    return classes[status] || 'gray';
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'course_name', header: 'Name' },
    { key: 'instructor_name', header: 'Instructor' },
    { key: 'semester', header: 'Semester' },
    { key: 'credits', header: 'Credits' },
    {
      key: 'enrolled_count',
      header: 'Enrolled',
      render: (val, row) => `${val}/${row.max_capacity}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${getStatusPillClass(String(val))}`}>{String(val)}</span>,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Course</button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search courses..."
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.semester || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, semester: e.target.value as Semester || undefined, page: 1 }))}
          >
            <option value="">All Semesters</option>
            {SEMESTER_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as CourseStatus || undefined, page: 1 }))}
          >
            <option value="">All Status</option>
            {COURSE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : (
          <>
            <DataTable
              data={courses}
              columns={columns}
              keyExtractor={(row) => row.id}
              onRowClick={(row) => navigate(`/courses/${row.id}`)}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
                <button
                  className="pagination-btn"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editCourse ? 'Edit Course' : 'Add Course'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Course Code <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.course_code}
                    onChange={(e) => setFormData((prev) => ({ ...prev, course_code: e.target.value }))}
                    disabled={!!editCourse}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Course Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.course_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, course_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credits <span className="required">*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min={1}
                    max={12}
                    value={formData.credits}
                    onChange={(e) => setFormData((prev) => ({ ...prev, credits: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Semester <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={formData.semester}
                    onChange={(e) => setFormData((prev) => ({ ...prev, semester: e.target.value as Semester }))}
                  >
                    {SEMESTER_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Academic Year</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="2024-2025"
                    value={formData.academic_year || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, academic_year: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.instructor_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, instructor_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    min={1}
                    value={formData.max_capacity}
                    onChange={(e) => setFormData((prev) => ({ ...prev, max_capacity: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="MWF 9:00-10:00 AM"
                    value={formData.schedule || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, schedule: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Room 101"
                    value={formData.location || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as CourseStatus }))}
                  >
                    {COURSE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editCourse ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}