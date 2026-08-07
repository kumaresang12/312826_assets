import { useState, useEffect } from 'react';
import { list_courses, create_course, update_course, delete_course } from '../api-client';
import type { Course, CourseCreate, CourseUpdate, CourseListParams } from '../types';
import { COURSE_CATEGORY_OPTIONS, POPULATION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseCreate>({ code: '', name: '', category: 'security', duration_minutes: 30, is_mandatory: true, target_populations: [] });
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: CourseListParams) => {
    setLoading(true);
    try { const res = await list_courses(p); setCourses(res.items); setTotal(res.total); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (v: string) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    setSearchTimeout(setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ code: '', name: '', category: 'security', duration_minutes: 30, is_mandatory: true, is_active: true, target_populations: [] }); setShowModal(true); };
  const openEdit = (item: Course) => { setEditItem(item); setForm({ code: item.code, name: item.name, description: item.description, category: item.category, duration_minutes: item.duration_minutes, recurrence_days: item.recurrence_days, is_mandatory: item.is_mandatory, is_active: item.is_active, target_populations: item.target_populations }); setShowModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) { const { code, ...rest } = form; await update_course(editItem.id, rest as CourseUpdate); setToast('Course updated'); }
      else { await create_course(form); setToast('Course created'); }
      setShowModal(false);
      loadData(filters);
    } catch (err) { setToast((err as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this course?')) return;
    try { await delete_course(id); setToast('Course deleted'); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const toggleActive = async (item: Course) => {
    try { await update_course(item.id, { is_active: !item.is_active }); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const categoryPillClass = (c: string) => {
    const map: Record<string, string> = { security: 'pill-blue', privacy: 'pill-purple', ethics: 'pill-teal', safety: 'pill-orange', regulatory: 'pill-red', hr_policy: 'pill-gray' };
    return `pill ${map[c] || 'pill-gray'}`;
  };
  const columns: Column<Course>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: v => <span className={categoryPillClass(String(v))}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'duration_minutes', header: 'Duration (min)' },
    { key: 'is_mandatory', header: 'Mandatory', render: v => v ? '✅' : '❌' },
    { key: 'is_active', header: 'Active', render: (v, row) => <button className={`btn btn-sm ${v ? 'btn-success' : 'btn-secondary'}`} onClick={() => toggleActive(row)}>{v ? 'Active' : 'Inactive'}</button> },
    { key: 'target_populations', header: 'Populations', render: v => (v as string[]).slice(0, 2).map(p => <span key={p} className="chip">{p.replace(/_/g, ' ')}</span>) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Course</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input className="filter-input" placeholder="Search by name or code..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value as Course['category'] || undefined, page: 1 }))}>
            <option value="">All Categories</option>
            {COURSE_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <p className="text-danger">{error}</p> : courses.length === 0 ? (
          <div className="empty-state"><p>No courses found.</p><button className="btn btn-primary" onClick={openCreate}>Add First Course</button></div>
        ) : (
          <>
            <DataTable data={courses} columns={columns} keyField="id" actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {courses.length} of {total}</div>
              <div className="pagination-controls">
                <select className="filter-select" value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                  {[10, 20, 50].map(n => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span>Page {filters.page}</span>
                <button className="btn btn-sm btn-secondary" disabled={courses.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Course' : 'Add Course'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Code</label>
                <input className="form-input" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} required disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as Course['category'] }))} required>
                  {COURSE_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Duration (minutes)</label>
                <input className="form-input" type="number" min="1" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Recurrence (days)</label>
                <input className="form-input" type="number" min="0" value={form.recurrence_days || ''} onChange={e => setForm(f => ({ ...f, recurrence_days: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" checked={form.is_mandatory} onChange={e => setForm(f => ({ ...f, is_mandatory: e.target.checked }))} />
                <label>Mandatory</label>
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                <label>Active</label>
              </div>
              <div className="form-group">
                <label className="form-label required">Target Populations</label>
                <div className="multi-select">
                  {POPULATION_OPTIONS.map(p => (
                    <label key={p}>
                      <input type="checkbox" checked={form.target_populations.includes(p)} onChange={e => {
                        if (e.target.checked) setForm(f => ({ ...f, target_populations: [...f.target_populations, p] }));
                        else setForm(f => ({ ...f, target_populations: f.target_populations.filter(x => x !== p) }));
                      }} />
                      {p.replace(/_/g, ' ')}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}