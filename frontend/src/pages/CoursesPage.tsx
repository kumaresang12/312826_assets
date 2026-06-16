import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreate, CourseUpdate, CourseListParams, CourseStatus, Semester } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CourseListParams>(() => {
    const initialStatus = searchParams.get('status') as CourseStatus | null;
    return { page: 1, page_size: 20, status: initialStatus || undefined };
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editCourse, setEditCourse] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreate>({ course_code: '', course_name: '', department: '', semester: 'fall', year: new Date().getFullYear(), instructor_name: '', status: 'active', max_capacity: 30 });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [deptDebounce, setDeptDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadCourses = async (params: CourseListParams) => {
    setLoading(true);
    try {
      const res = await list_courses(params);
      setCourses(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadCourses(filters); }, [filters]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleDeptChange = (value: string) => {
    if (deptDebounce) clearTimeout(deptDebounce);
    setDeptDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, department: value || undefined, page: 1 }));
    }, 300));
  };
  const handleSemesterChange = (value: string) => {
    setFilters(f => ({ ...f, semester: value === '' ? undefined : value as Semester, page: 1 }));
  };
  const handleStatusChange = (value: string) => {
    setFilters(f => ({ ...f, status: value === '' ? undefined : value as CourseStatus, page: 1 }));
  };
  const openCreateModal = () => {
    setEditCourse(null);
    setForm({ course_code: '', course_name: '', department: '', semester: 'fall', year: new Date().getFullYear(), instructor_name: '', status: 'active', max_capacity: 30 });
    setModalOpen(true);
  };
  const openEditModal = (course: CourseResponse) => {
    setEditCourse(course);
    setForm({ course_code: course.course_code, course_name: course.course_name, department: course.department, semester: course.semester, year: course.year, instructor_name: course.instructor_name, schedule: course.schedule, room: course.room, max_capacity: course.max_capacity, status: course.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.course_code || !form.course_name || !form.department || !form.instructor_name) return;
    setSubmitting(true);
    try {
      if (editCourse) {
        const updateData: CourseUpdate = { course_name: form.course_name, department: form.department, semester: form.semester, year: form.year, instructor_name: form.instructor_name, schedule: form.schedule, room: form.room, max_capacity: form.max_capacity, status: form.status };
        await update_course(editCourse.id, updateData);
        showToast('success', 'Course updated successfully');
      } else {
        await create_course(form);
        showToast('success', 'Course created successfully');
      }
      setModalOpen(false);
      loadCourses(filters);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (course: CourseResponse) => {
    if (!window.confirm(`Delete ${course.course_name}?`)) return;
    try {
      await delete_course(course.id);
      showToast('success', 'Course deleted');
      loadCourses(filters);
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const getStatusPill = (status: CourseStatus) => {
    const cls = status === 'active' ? 'pill-success' : status === 'inactive' ? 'pill-gray' : 'pill-info';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'course_name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'semester', header: 'Semester', render: (_, r) => `${r.semester} ${r.year}` },
    { key: 'instructor_name', header: 'Instructor' },
    { key: 'enrolled_count', header: 'Enrolled', render: (_, r) => `${r.enrolled_count}/${r.max_capacity}` },
    { key: 'status', header: 'Status', render: (_, r) => getStatusPill(r.status) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => openEditModal(r)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="btn-icon danger" onClick={() => handleDelete(r)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">{total} total courses</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Course
        </button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or code..." onChange={e => handleSearchChange(e.target.value)} />
        <input type="text" className="filter-input" placeholder="Filter by department..." onChange={e => handleDeptChange(e.target.value)} />
        <select className="filter-input" onChange={e => handleSemesterChange(e.target.value)} defaultValue="">
          <option value="">All Semesters</option>
          {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-input" onChange={e => handleStatusChange(e.target.value)} value={filters.status || ''}>
          <option value="">All Statuses</option>
          {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : (
          <DataTable data={courses} columns={columns} keyExtractor={r => r.id} onRowClick={r => navigate(`/courses/${r.id}`)} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editCourse ? 'Edit Course' : 'Add Course'}</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Course Code</label><input type="text" className="form-input" value={form.course_code} onChange={e => setForm({ ...form, course_code: e.target.value })} disabled={!!editCourse} /></div>
                <div className="form-group"><label className="form-label required">Course Name</label><input type="text" className="form-input" value={form.course_name} onChange={e => setForm({ ...form, course_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Department</label><input type="text" className="form-input" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Instructor</label><input type="text" className="form-input" value={form.instructor_name} onChange={e => setForm({ ...form, instructor_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Semester</label><select className="form-input" value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value as Semester })}>{SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Year</label><input type="number" className="form-input" value={form.year} onChange={e => setForm({ ...form, year: Number(e.target.value) })} min="2020" max="2100" /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Schedule</label><input type="text" className="form-input" value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value || null })} placeholder="e.g. Mon/Wed 9:00-10:30" /></div>
                <div className="form-group"><label className="form-label">Room</label><input type="text" className="form-input" value={form.room || ''} onChange={e => setForm({ ...form, room: e.target.value || null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Max Capacity</label><input type="number" className="form-input" value={form.max_capacity || 30} onChange={e => setForm({ ...form, max_capacity: Number(e.target.value) })} min="1" /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as CourseStatus })}>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.course_code || !form.course_name || !form.department || !form.instructor_name}>
                {submitting ? 'Saving...' : editCourse ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}