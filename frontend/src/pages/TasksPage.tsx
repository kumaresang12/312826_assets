import { useState, useEffect } from 'react';
import { get_tasks, get_patients, get_staff, create_task, update_task, delete_task, update_task_status } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import type { TaskResponse, TaskListParams, TaskCreate, TaskUpdate, PatientResponse, StaffResponse, TaskStatus, TaskPriority } from '../types';
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [staff, setStaff] = useState<StaffResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ patient_id: '', assigned_to_id: '', title: '', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [pRes, sRes] = await Promise.all([get_patients({ page_size: 100 }), get_staff({ page_size: 100 })]);
        setPatients(pRes.items); setStaff(sRes.items);
      } catch (e) { setError((e as Error).message); }
    };
    loadRefs();
  }, []);
  useEffect(() => { loadTasks(); }, [filters, page]);
  const loadTasks = async () => {
    setLoading(true);
    try { const res = await get_tasks({ ...filters, page, page_size: 20 }); setTasks(res.items); setTotal(res.total); setTotalPages(res.total_pages); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300);
    setDebounce(t);
  };
  const handleCreate = () => { setEditingTask(null); setForm({ patient_id: '', assigned_to_id: '', title: '', priority: 'medium' }); setShowModal(true); };
  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({ patient_id: task.patient_id, assigned_to_id: task.assigned_to_id, title: task.title, description: task.description, priority: task.priority, due_date: task.due_date });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try { await delete_task(id); setToast('Task deleted'); loadTasks(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingTask) { await update_task(editingTask.id, form as TaskUpdate); setToast('Task updated'); }
      else { await create_task(form); setToast('Task created'); }
      setShowModal(false); loadTasks();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleStatusChange = async (task: TaskResponse, status: TaskStatus) => {
    try { await update_task_status(task.id, status); loadTasks(); }
    catch (e) { setToast((e as Error).message); }
  };
  const statusPillClass = (status: TaskStatus) => status === 'assigned' ? 'pill pill-yellow' : status === 'in_progress' ? 'pill pill-blue' : status === 'completed' ? 'pill pill-green' : 'pill pill-purple';
  const priorityPillClass = (priority: TaskPriority) => priority === 'low' ? 'pill pill-gray' : priority === 'medium' ? 'pill pill-blue' : priority === 'high' ? 'pill pill-orange' : 'pill pill-red';
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title', render: (_, row) => <span>{row.title} {row.is_overdue && <span className="pill pill-red" style={{ marginLeft: '0.5rem' }}>Overdue</span>}</span> },
    { key: 'patient_name', header: 'Patient' },
    { key: 'priority', header: 'Priority', render: (_, row) => <span className={priorityPillClass(row.priority)}>{row.priority}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as TaskStatus)}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'assigned_to_name', header: 'Assigned To' },
    { key: 'due_date', header: 'Due Date', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Tasks</h1><button className="btn btn-primary" onClick={handleCreate}>+ Add Task</button></div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => { setFilters(f => ({ ...f, priority: e.target.value as TaskPriority || undefined })); setPage(1); }}>
          <option value="">All Priorities</option>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.assigned_to_id || ''} onChange={e => { setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Assignees</option>{staff.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={tasks} columns={columns} keyField="id" />}
        <div className="pagination">
          <span className="pagination-info">Showing {tasks.length} of {total}</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingTask ? 'Edit Task' : 'Add Task'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              {!editingTask && <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}><option value="">Select...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>}
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Assigned To</label><select className="form-select" value={form.assigned_to_id} onChange={e => setForm(f => ({ ...f, assigned_to_id: e.target.value }))}><option value="">Select...</option>{staff.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="datetime-local" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}