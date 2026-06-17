import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, list_students, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, StudentResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20, is_overdue: searchParams.get('is_overdue') === 'true' ? true : undefined });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ student_id: '', title: '', category: 'academic' });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (f: TaskListParams) => {
    setLoading(true);
    try {
      const [res, st] = await Promise.all([list_tasks(f), list_students({ page_size: 100 })]);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setStudents(st.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_task(form);
      setShowCreate(false);
      setForm({ student_id: '', title: '', category: 'academic' });
      loadData(filters);
      setToast('Task created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSaving(true);
    try {
      await update_task(showEdit.id, editForm);
      setShowEdit(null);
      loadData(filters);
      setToast('Task updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      loadData(filters);
      setToast('Task deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (t: TaskResponse, status: TaskUpdate['status']) => {
    try {
      await update_task(t.id, { status });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (t: TaskResponse) => {
    setShowEdit(t);
    setEditForm({ title: t.title, description: t.description, category: t.category, status: t.status, due_date: t.due_date, depends_on_task_id: t.depends_on_task_id });
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'student_name', header: 'Student' },
    { key: 'category', header: 'Category', render: (_, r) => <span className={`pill pill-${r.category}`}>{r.category}</span> },
    { key: 'status', header: 'Status', render: (_, r) => (
      <select className="inline-select" value={r.status} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(r, e.target.value as TaskUpdate['status'])}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'due_date', header: 'Due Date', render: (_, r) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {formatDate(r.due_date)}
        {r.is_overdue && <span className="overdue-badge">Overdue</span>}
      </div>
    )},
    { key: 'is_overdue', header: '', render: () => null },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="icon-btn" onClick={e => { e.stopPropagation(); openEdit(r); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(r.id); }} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value as TaskListParams['category'] || undefined, page: 1 }))}>
          <option value="">All Categories</option>
          {TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="filter-checkbox">
          <input type="checkbox" checked={filters.is_overdue || false} onChange={e => setFilters(f => ({ ...f, is_overdue: e.target.checked || undefined, page: 1 }))} />
          Overdue Only
        </label>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} emptyMessage="No tasks found." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Task</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Student <span className="required">*</span></label><select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Category <span className="required">*</span></label><select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as TaskCreate['category'] }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.student_id || !form.title}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Task</span><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={editForm.category || ''} onChange={e => setEditForm(f => ({ ...f, category: e.target.value as TaskUpdate['category'] }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as TaskUpdate['status'] }))}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}