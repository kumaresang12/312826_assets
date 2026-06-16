import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CourseResponse, CourseCreateRequest, CourseUpdateRequest, CourseListParams, CourseStatus, Semester } from '../types';
import { COURSE_STATUS_OPTIONS, SEMESTER_OPTIONS } from '../types';

function getStatusPill(status: CourseStatus) {
  const colors: Record<CourseStatus, string> = { active: 'green', inactive: 'gray', completed: 'blue' };
  return <span className={`pill pill-${colors[status]}`}>{status}</span>;
}

export default function CoursesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20, status: (searchParams.get('status') as CourseStatus) || undefined });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editCourse, setEditCourse] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreateRequest>({ course_code: '', name: '', department: '', semester: 'fall', year: new Date().getFullYear(), status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: CourseListParams) => {
    setLoading(true);
    try {
      const res = await list_courses(params);
      setCourses(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(filters); }, [filters, loadData]);

  const showToast = (msg: string, type: string) => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = (v: string) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    setSearchTimeout(setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300));
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_course(form);
      showToast('Course created', 'success');
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const handleUpdate = async () => {
    if (!editCourse) return;
    setSaving(true);
    try {
      const updateData: CourseUpdateRequest = {
        name: form.name,
        description: form.description,
        department: form.department,
        semester: form.semester,
        year: form.year,
        instructor_name: form.instructor_name,
        max_capacity: form.max_capacity,
        status: form.status
      };
      await update_course(editCourse.id, updateData);
      showToast('Course updated', 'success');
      setShowModal(false);
      setEditCourse(null);
      resetForm();
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await delete_course(id);
      showToast('Course deleted', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };

  const openEdit = (c: CourseResponse) => {
    setEditCourse(c);
    setForm({
      course_code: c.course_code,
      name: c.name,
      description: c.description,
      department: c.department,
      semester: c.semester,
      year: c.year,
      instructor_name: c.instructor_name,
      max_capacity: c.max_capacity,
      status: c.status
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({ course_code: '', name: '', department: '', semester: 'fall', year: new Date().getFullYear(), status: 'active' });
  };

  const columns: Column<CourseResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'semester', header: 'Semester', render: (_, r) => `${r.semester} ${r.year}` },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'enrolled_count', header: 'Enrolled', render: (_, r) => `${r.enrolled_count}/${r.max_capacity}` },
    { key: 'status', header: 'Status', render: (_, r) => getStatusPill(r.status) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell">
        <button className="btn btn-secondary btn-icon" onClick={e => { e.stopPropagation(); openEdit(r); }}>✏️</button>
        <button className="btn btn-danger btn-icon" onClick={e => { e.stopPropagation(); handleDelete(r.id); }}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Courses</h2>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditCourse(null); setShowModal(true); }}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Code or name..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input className="input" placeholder="Filter by department" value={filters.department || ''} onChange={e => setFilters(f => ({ ...f, department: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Semester</label>
          <select className="select" value={filters.semester || ''} onChange={e => setFilters(f => ({ ...f, semester: e.target.value as Semester || undefined, page: 1 }))}>
            <option value="">All</option>
            {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as CourseStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={courses} columns={columns} loading={loading} onRowClick={r => navigate(`/courses/${r.id}`)} keyExtractor={r => r.id} />
        {!loading && courses.length > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {courses.length} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span style={{ padding: '0 12px', color: 'var(--text-muted)' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editCourse ? 'Edit Course' : 'Add Course'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Course Code <span className="required">*</span></label>
                  <input className="input" value={form.course_code} onChange={e => setForm(f => ({ ...f, course_code: e.target.value }))} disabled={!!editCourse} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as CourseStatus }))}>
                    {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Department <span className="required">*</span></label>
                  <input className="input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor</label>
                  <input className="input" value={form.instructor_name || ''} onChange={e => setForm(f => ({ ...f, instructor_name: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Semester <span className="required">*</span></label>
                  <select className="select" value={form.semester} onChange={e => setForm(f => ({ ...f, semester: e.target.value as Semester }))}>
                    {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year <span className="required">*</span></label>
                  <input className="input" type="number" min={2020} max={2100} value={form.year} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Max Capacity</label>
                <input className="input" type="number" min={1} value={form.max_capacity || 30} onChange={e => setForm(f => ({ ...f, max_capacity: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editCourse ? handleUpdate : handleCreate} disabled={saving || !form.course_code || !form.name || !form.department}>
                {saving ? 'Saving...' : editCourse ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}