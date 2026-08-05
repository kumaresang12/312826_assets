import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, complete_task, list_employees } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskCategory, TaskPriority, AssignedRole, EmployeeResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS, ASSIGNED_ROLE_OPTIONS } from '../types';

export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    employee_id: undefined,
    status: (searchParams.get('status') as TaskStatus) || undefined,
    category: undefined,
    assigned_to: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ employee_id: '', title: '', category: 'document', due_date: '' });
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);

  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [tasksData, employeesData] = await Promise.all([
        list_tasks(params),
        list_employees({ page_size: 100 })
      ]);
      setTasks(tasksData.items);
      setTotal(tasksData.total);
      setEmployees(employeesData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ employee_id: '', title: '', category: 'document', due_date: '', description: '', priority: 'medium', assigned_to: '', assigned_role: undefined });
    setShowModal(true);
  };

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({ employee_id: task.employee_id, title: task.title, category: task.category, due_date: task.due_date, description: task.description || '', priority: task.priority, assigned_to: task.assigned_to || '', assigned_role: task.assigned_role });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingTask) {
        const updateData: TaskUpdate = { title: form.title, description: form.description, category: form.category, priority: form.priority, due_date: form.due_date, assigned_to: form.assigned_to, assigned_role: form.assigned_role };
        await update_task(editingTask.id, updateData);
        setToast('Task updated successfully');
      } else {
        await create_task(form);
        setToast('Task created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      setToast('Task deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleComplete = async (task: TaskResponse) => {
    setCompleting(task.id);
    try {
      await complete_task(task.id);
      setToast('Task completed');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };

  const handleStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    try {
      await update_task(task.id, { status: newStatus });
      setToast('Status updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'category', header: 'Category', render: (v) => <span className="pill">{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="filter-select" value={String(v)} onChange={(e) => { e.stopPropagation(); handleStatusChange(row, e.target.value as TaskStatus); }} onClick={(e) => e.stopPropagation()} style={{ minWidth: '100px', padding: '0.25rem' }}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'due_date', header: 'Due Date' },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => String(v || '-') },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.status !== 'completed' && <button className="btn btn-success btn-sm" onClick={(e) => { e.stopPropagation(); handleComplete(row); }} disabled={completing === row.id}>{completing === row.id ? '...' : '✓'}</button>}
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.employee_id || ''} onChange={(e) => setFilters(f => ({ ...f, employee_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Employees</option>
            {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: (e.target.value as TaskStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.category || ''} onChange={(e) => setFilters(f => ({ ...f, category: (e.target.value as TaskCategory) || undefined, page: 1 }))}>
            <option value="">All Categories</option>
            {TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="text" className="filter-input" placeholder="Assigned to..." value={filters.assigned_to || ''} onChange={(e) => setFilters(f => ({ ...f, assigned_to: e.target.value || undefined, page: 1 }))} />
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={tasks} columns={columns} onRowClick={(row) => navigate(`/tasks/${row.id}`)} keyExtractor={(row) => row.id} />
            <div className="pagination">
              <div className="pagination-info">Showing {tasks.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={tasks.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editingTask ? 'Edit Task' : 'Add Task'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              {!editingTask && (
                <div className="form-group"><label className="form-label">Employee <span className="required">*</span></label><select className="form-select" value={form.employee_id} onChange={(e) => setForm(f => ({ ...f, employee_id: e.target.value }))}><option value="">Select Employee</option>{employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}</select></div>
              )}
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input type="text" className="form-input" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Category <span className="required">*</span></label><select className="form-select" value={form.category} onChange={(e) => setForm(f => ({ ...f, category: e.target.value as TaskCategory }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority || 'medium'} onChange={(e) => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Due Date <span className="required">*</span></label><input type="date" className="form-input" value={form.due_date} onChange={(e) => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Assigned To</label><input type="text" className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Assigned Role</label><select className="form-select" value={form.assigned_role || ''} onChange={(e) => setForm(f => ({ ...f, assigned_role: e.target.value as AssignedRole || undefined }))}><option value="">Select Role</option>{ASSIGNED_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}