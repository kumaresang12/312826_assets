import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course, get_current_user, list_applications, create_application } from '../api-client';
import type { CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, UserResponse, ApplicationDetailResponse } from '../types';
import { COURSE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [myApps, setMyApps] = useState<ApplicationDetailResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CourseListParams>({
    search: '', status: (searchParams.get('status') as CourseListParams['status']) || undefined, page: 1, page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreateRequest>({
    name: '', description: '', capacity: 30, start_date: '', end_date: '', status: 'ACTIVE'
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [applying, setApplying] = useState<string | null>(null);
  useEffect(() => {
    const loadUser = async () => {
      try {
        const u = await get_current_user();
        setUser(u);
        if (u.role === 'STUDENT') {
          const apps = await list_applications();
          setMyApps(apps.items);
        }
      } catch { /* ignore */ }
    };
    loadUser();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const params: CourseListParams = { ...filters };
      if (user?.role === 'STUDENT') params.status = 'ACTIVE';
      const res = await list_courses(params);
      setCourses(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_course(form);
      setCourses([created, ...courses]);
      setShowModal(false);
      resetForm();
      setToast('Course created successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingCourse) return;
    setSaving(true);
    try {
      const updated = await update_course(editingCourse.id, form as CourseUpdateRequest);
      setCourses(courses.map(c => c.id === updated.id ? updated : c));
      setShowModal(false);
      setEditingCourse(null);
      resetForm();
      setToast('Course updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await delete_course(id);
      setCourses(courses.filter(c => c.id !== id));
      setToast('Course deleted');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleApply = async (courseId: string) => {
    setApplying(courseId);
    try {
      await create_application({ course_id: courseId });
      setToast('Application created! Go to My Application to continue.');
      setTimeout(() => {
        setToast(null);
        navigate('/applications');
      }, 2000);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setApplying(null);
    }
  };
  const resetForm = () => {
    setForm({ name: '', description: '', capacity: 30, start_date: '', end_date: '', status: 'ACTIVE' });
  };
  const openEdit = (course: CourseResponse) => {
    setEditingCourse(course);
    setForm({
      name: course.name, description: course.description, capacity: course.capacity,
      start_date: course.start_date, end_date: course.end_date, status: course.status
    });
    setShowModal(true);
  };
  const isAdmin = user?.role === 'ADMIN';
  const hasApplied = (courseId: string) => myApps.some(a => a.course_id === courseId);
  const getStatusPill = (status: string) => {
    return <span className={`pill ${status === 'ACTIVE' ? 'pill-green' : 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<CourseResponse>[] = isAdmin ? [
    { key: 'name', header: 'Name' },
    { key: 'capacity', header: 'Capacity' },
    { key: 'enrolled_count', header: 'Enrolled' },
    { key: 'available_seats', header: 'Available', render: (v, r) => String((r.available_seats ?? r.capacity - r.enrolled_count)) },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="action-btn edit" onClick={() => openEdit(r)} title="Edit">✏️</button>
        <button className="action-btn delete" onClick={() => handleDelete(r.id)} title="Delete">🗑️</button>
      </div>
    )}
  ] : [
    { key: 'name', header: 'Course Name' },
    { key: 'description', header: 'Description', render: v => String(v).substring(0, 50) + '...' },
    { key: 'available_seats', header: 'Seats Available', render: (_, r) => String(r.available_seats ?? r.capacity - r.enrolled_count) },
    { key: 'start_date', header: 'Starts' },
    { key: 'id', header: 'Action', render: (_, r) => hasApplied(r.id) ? <span className="pill pill-blue">Applied</span> : (
      <button className="btn btn-primary btn-sm" onClick={() => handleApply(r.id)} disabled={applying === r.id}>
        {applying === r.id ? 'Applying...' : 'Apply'}
      </button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1>{isAdmin ? 'Manage Courses' : 'Available Courses'}</h1>
        {isAdmin && <button className="btn btn-primary" onClick={() => { resetForm(); setEditingCourse(null); setShowModal(true); }}>+ Add Course</button>}
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" placeholder="Search courses..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          {isAdmin && (
            <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as CourseListParams['status'] || undefined, page: 1 })}>
              <option value="">All Status</option>
              {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
        </div>
        <DataTable data={courses} columns={columns} keyField="id" loading={loading} emptyMessage="No courses found" />
        {total > filters.page_size! && (
          <div className="pagination">
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page! - 1 })}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters({ ...filters, page: filters.page! + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingCourse ? 'Edit Course' : 'Create Course'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description *</label>
                <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Capacity *</label>
                <input type="number" min={1} max={500} value={form.capacity} onChange={e => setForm({ ...form, capacity: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Start Date *</label>
                <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>End Date *</label>
                <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as CourseCreateRequest['status'] })}>
                  {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingCourse ? handleUpdate : handleCreate} disabled={saving || !form.name || !form.description || !form.start_date || !form.end_date}>
                {saving ? 'Saving...' : (editingCourse ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}