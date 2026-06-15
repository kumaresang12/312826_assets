import { useState, useEffect } from 'react';
import { list_courses, create_course, update_course, delete_course, list_departments } from '../api-client';
import type { CourseResponse, CourseCreateRequest, CourseListParams, DepartmentResponse } from '../types';
import { COURSE_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CourseResponse | null>(null);
  const [form, setForm] = useState<CourseCreateRequest>({ code: '', title: '', department_id: '', credit_hours: 3 });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, depts] = await Promise.all([list_courses(filters), list_departments({ page_size: 100 })]);
      setCourses(res.items);
      setMeta(res.meta);
      setDepartments(depts.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try { await create_course(form); setModalOpen(false); setToast('Course created'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { await update_course(editItem.id, form); setModalOpen(false); setToast('Course updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this course?')) return;
    try { await delete_course(id); setToast('Course deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: CourseResponse) => {
    setEditItem(item);
    setForm({ code: item.code, title: item.title, department_id: item.department_id, credit_hours: item.credit_hours, description: item.description || '', level: item.level as CourseCreateRequest['level'], lecture_hours: item.lecture_hours || undefined, lab_hours: item.lab_hours || undefined, is_active: item.is_active });
    setModalOpen(true);
  };
  const columns: Column<CourseResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'title', header: 'Title' },
    { key: 'department_name', header: 'Department' },
    { key: 'credit_hours', header: 'Credits' },
    { key: 'level', header: 'Level', render: v => (v as string) || '—' },
    { key: 'section_count', header: 'Sections' },
    { key: 'is_active', header: 'Status', render: v => <span className={`status-badge status-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Courses</h1><p className="page-subtitle">Manage course catalog</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ code: '', title: '', department_id: '', credit_hours: 3 }); setModalOpen(true); }}>+ Add Course</button>
      </div>
      <div className="card">
        <div className="filter-bar">
          <input className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select className="form-select" value={filters.department_id || ''} onChange={e => setFilters({ ...filters, department_id: e.target.value, page: 1 })}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="form-select" value={filters.level || ''} onChange={e => setFilters({ ...filters, level: e.target.value as CourseListParams['level'], page: 1 })}>
            <option value="">All Levels</option>
            {COURSE_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <DataTable data={courses} columns={columns} loading={loading} emptyMessage="No courses found." />
        <div className="pagination">
          <div className="pagination-info">Showing {courses.length} of {meta.total_items}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={meta.page <= 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
            <span className="pagination-btn active">{meta.page}</span>
            <button className="pagination-btn" disabled={meta.page >= meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Add'} Course</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Code *</label><input className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Title *</label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Department *</label>
                  <select className="form-select" value={form.department_id} onChange={e => setForm({ ...form, department_id: e.target.value })}>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Credit Hours *</label><input className="form-input" type="number" value={form.credit_hours} onChange={e => setForm({ ...form, credit_hours: Number(e.target.value) })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Level</label>
                  <select className="form-select" value={form.level || ''} onChange={e => setForm({ ...form, level: e.target.value as CourseCreateRequest['level'] })}>
                    <option value="">Select Level</option>
                    {COURSE_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}