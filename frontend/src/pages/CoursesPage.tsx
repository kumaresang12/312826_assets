import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, CourseStatus, Semester } from '../types';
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
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreateRequest>({ course_code: '', name: '', department: '', semester: 'fall', year: new Date().getFullYear(), status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: CourseListParams) => {
    setLoading(true);
    try {
      const data = await list_courses(params);
      setCourses(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ course_code: '', name: '', department: '', semester: 'fall', year: new Date().getFullYear(), status: 'active' });
    setModalOpen(true);
  };
  const openEdit = (item: CourseResponse) => {
    setEditItem(item);
    setForm({
      course_code: item.course_code, name: item.name, description: item.description,
      department: item.department, instructor_name: item.instructor_name, semester: item.semester,
      year: item.year, credits: item.credits, max_students: item.max_students, status: item.status
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const { course_code, ...updateData } = form;
        await update_course(editItem.id, updateData as CourseUpdateRequest);
        setToast('Course updated successfully');
      } else {
        await create_course(form);
        setToast('Course created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await delete_course(id);
      setToast('Course deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: CourseStatus) => {
    const cls = status === 'active' ? 'pill-active' : status === 'inactive' ? 'pill-inactive' : 'pill-completed';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'semester', header: 'Semester' },
    { key: 'year', header: 'Year' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'enrolled_count', header: 'Enrolled', render: v => v ?? 0 },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as CourseStatus) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" title="View" onClick={() => navigate(`/courses/${row.id}`)}>👁</button>
        <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Code or name..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input type="text" className="filter-input" placeholder="Department..." onChange={e => setFilters(f => ({ ...f, department: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Semester</label>
          <select className="filter-select" value={filters.semester || ''} onChange={e => setFilters(f => ({ ...f, semester: e.target.value as Semester || undefined, page: 1 }))}>
            <option value="">All</option>
            {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as CourseStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable<CourseResponse> data={courses} columns={columns} loading={loading} emptyMessage="No courses found" onRowClick={row => navigate(`/courses/${row.id}`)} />
      <div className="pagination">
        <span className="pagination-info">Showing {courses.length} of {total} courses</span>
        <div className="pagination-btns">
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Course' : 'Add Course'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Course Code</label>
                    <input type="text" className="form-input" value={form.course_code} onChange={e => setForm(f => ({ ...f, course_code: e.target.value }))} required disabled={!!editItem} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Name</label>
                    <input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Department</label>
                    <input type="text" className="form-input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Instructor</label>
                    <input type="text" className="form-input" value={form.instructor_name || ''} onChange={e => setForm(f => ({ ...f, instructor_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Semester</label>
                    <select className="form-select" value={form.semester} onChange={e => setForm(f => ({ ...f, semester: e.target.value as Semester }))} required>
                      {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Year</label>
                    <input type="number" className="form-input" value={form.year} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))} min={2000} max={2100} required />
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
                  <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as CourseStatus }))}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}