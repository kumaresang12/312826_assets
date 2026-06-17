import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_tasks, create_task, update_task, delete_task, list_students } from '../api-client';
import { TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS } from '../types';
import type { TaskResponse, TaskListParams, TaskCreate, TaskUpdate, StudentResponse, TaskStatus, TaskCategory } from '../types';
export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TaskListParams>({
    is_overdue: searchParams.get('is_overdue') === 'true' ? true : undefined,
    page: 1,
    page_size: 20
  });
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ student_id: '', title: '', due_date: '', category: 'other' });
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadStudents = async () => {
    try {
      const res = await list_students({ page_size: 100 });
      setStudents(res.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadStudents(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_task(form);
      setShowModal(false);
      setForm({ student_id: '', title: '', due_date: '', category: 'other' });
      setEditTask(null);
      setToast('Task created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editTask) return;
    try {
      const upd: TaskUpdate = { title: form.title, description: form.description, due_date: form.due_date, category: form.category };
      await update_task(editTask.id, upd);
      setShowModal(false);
      setEditTask(null);
      setToast('Task updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    try {
      await update_task(task.id, { status: newStatus });
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openCreate = () => {
    setEditTask(null);
    setForm({ student_id: '', title: '', due_date: '', category: 'other' });
    setShowModal(true);
  };
  const openEdit = (task: TaskResponse) => {
    setEditTask(task);
    setForm({ student_id: task.student_id, title: task.title, description: task.description, due_date: task.due_date, category: task.category });
    setShowModal(true);
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'student_name', header: 'Student' },
    { key: 'category', header: 'Category', render: v => String(v).replace('_', ' ') },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value as TaskStatus)}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="badge-overdue">OVERDUE</span> : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as TaskStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <label className="checkbox-label">
          <input type="checkbox" checked={filters.is_overdue === true} onChange={e => setFilters(f => ({ ...f, is_overdue: e.target.checked ? true : undefined, page: 1 }))} />
          Overdue only
        </label>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<TaskResponse>
              data={tasks}
              columns={columns}
              actions={row => (
                <>
                  <button className="btn btn-sm btn-icon" onClick={() => openEdit(row)}>✏️</button>
                  <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
                </>
              )}
            />
            {tasks.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {tasks.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                  <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editTask ? 'Edit Task' : 'Add Task'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            {!editTask && (
              <div className="form-group"><label className="form-label">Student <span className="required">*</span></label><select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}><option value="">Select student...</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
            )}
            <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} /></div>
            <div className="form-group"><label className="form-label">Due Date <span className="required">*</span></label><input className="form-input" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={form.category || 'other'} onChange={e => setForm(f => ({ ...f, category: e.target.value as TaskCategory }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editTask ? handleUpdate : handleCreate}>{editTask ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}