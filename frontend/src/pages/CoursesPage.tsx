import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreate, CourseUpdate, CourseListParams } from '../types';
import { COURSE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<CourseListParams>({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [createForm, setCreateForm] = useState<CourseCreate>({ title: '', code: '', credits: 3, status: 'draft' });
  const [editForm, setEditForm] = useState<CourseUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadCourses = async (params: CourseListParams) => {
    setLoading(true);
    try {
      const res = await list_courses(params);
      setCourses(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCourses(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_course(createForm);
      showToast('Course created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ title: '', code: '', credits: 3, status: 'draft' });
      loadCourses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEdit = async () => {
    if (!editingCourse) return;
    try {
      await update_course(editingCourse.id, editForm);
      showToast('Course updated successfully', 'success');
      setShowEditModal(false);
      setEditingCourse(null);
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
  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course);
    setEditForm({ title: course.title, description: course.description, credits: course.credits, status: course.status, start_date: course.start_date, end_date: course.end_date, capacity: course.capacity });
    setShowEditModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { draft: 'pill-gray', published: 'pill-green', archived: 'pill-orange' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'credits', header: 'Credits' },
    { key: 'capacity', header: 'Capacity', render: v => v || '-' },
    { key: 'enrolled_count', header: 'Enrolled' },
    { key: 'available_seats', header: 'Available', render: v => v ?? '-' },
    { key: 'start_date', header: 'Start Date', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => navigate(`/courses/${row.id}`)} title="View">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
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
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Course</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input type="text" className="filter-input" placeholder="Search by title or code..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
          <select className="filter-select" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
            <option value="">All Status</option>
            {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={courses} columns={columns} keyField="id" onRowClick={row => navigate(`/courses/${row.id}`)} />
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
              <h2 className="modal-title">Add Course</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Code <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.code} onChange={e => setCreateForm(f => ({ ...f, code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Credits</label>
                <input type="number" className="form-input" min="1" max="12" value={createForm.credits || 3} onChange={e => setCreateForm(f => ({ ...f, credits: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={createForm.status || 'draft'} onChange={e => setCreateForm(f => ({ ...f, status: e.target.value as CourseCreate['status'] }))}>
                  {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={createForm.start_date || ''} onChange={e => setCreateForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={createForm.end_date || ''} onChange={e => setCreateForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity</label>
                <input type="number" className="form-input" min="1" value={createForm.capacity || ''} onChange={e => setCreateForm(f => ({ ...f, capacity: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingCourse && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Credits</label>
                <input type="number" className="form-input" min="1" max="12" value={editForm.credits || ''} onChange={e => setEditForm(f => ({ ...f, credits: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as CourseUpdate['status'] }))}>
                  {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={editForm.start_date || ''} onChange={e => setEditForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={editForm.end_date || ''} onChange={e => setEditForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity</label>
                <input type="number" className="form-input" min="1" value={editForm.capacity || ''} onChange={e => setEditForm(f => ({ ...f, capacity: e.target.value ? Number(e.target.value) : undefined }))} />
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