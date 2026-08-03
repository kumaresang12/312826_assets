import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_team_members } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, TASK_PHASE_OPTIONS } from '../types';

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', phase: 'core_migration', priority: 'P2', status: 'not_started' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTasks = async (p: TaskListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_tasks({ ...p, page: pg, page_size: 20 });
      setTasks(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ is_active: true, page_size: 100 });
      setTeamMembers(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadTasks(filters, page);
    loadTeamMembers();
  }, []);

  useEffect(() => {
    loadTasks(filters, page);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300));
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_task(form);
      setToast('Task created');
      setModalOpen(false);
      setForm({ title: '', phase: 'core_migration', priority: 'P2', status: 'not_started' });
      loadTasks(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editTask) return;
    setSubmitting(true);
    try {
      const updateData: TaskUpdate = {
        title: form.title,
        description: form.description,
        phase: form.phase,
        priority: form.priority,
        status: form.status,
        assignee_id: form.assignee_id,
        due_date: form.due_date,
        estimated_hours: form.estimated_hours,
        actual_hours: form.actual_hours,
        component_name: form.component_name,
      };
      await update_task(editTask.id, updateData);
      setToast('Task updated');
      setEditTask(null);
      setModalOpen(false);
      loadTasks(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted');
      loadTasks(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (task: TaskResponse, status: string) => {
    try {
      await update_task(task.id, { status: status as TaskResponse['status'] });
      loadTasks(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openCreate = () => {
    setEditTask(null);
    setForm({ title: '', phase: 'core_migration', priority: 'P2', status: 'not_started' });
    setModalOpen(true);
  };

  const openEdit = (task: TaskResponse) => {
    setEditTask(task);
    setForm({
      title: task.title,
      description: task.description || undefined,
      phase: task.phase,
      priority: task.priority,
      status: task.status,
      assignee_id: task.assignee_id,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      component_name: task.component_name,
    });
    setModalOpen(true);
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title', render: (_, row) => <span className={row.is_overdue ? 'overdue-text' : ''}>{row.title}</span> },
    { key: 'phase', header: 'Phase', render: (v) => String(v).replace('_', ' ') },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-priority-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <select
          className={`pill pill-status-${v}`}
          value={String(v)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
        >
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="overdue-text">⚠ Yes</span> : '-' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search tasks..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as TaskListParams['status'] || undefined })); setPage(1); }}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => { setFilters((f) => ({ ...f, priority: e.target.value as TaskListParams['priority'] || undefined })); setPage(1); }}>
          <option value="">All Priority</option>
          {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={(e) => { setFilters((f) => ({ ...f, phase: e.target.value as TaskListParams['phase'] || undefined })); setPage(1); }}>
          <option value="">All Phases</option>
          {TASK_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => { setFilters((f) => ({ ...f, assignee_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Assignees</option>
          {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading tasks...</div> : (
        <DataTable<TaskResponse>
          data={tasks}
          columns={columns}
          keyField="id"
          actions={(row) => (
            <>
              <button className="btn btn-icon" title="View" onClick={() => navigate(`/tasks/${row.id}`)}>👁️</button>
              <button className="btn btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )}
        />
      )}
      <div className="pagination">
        <span className="pagination-info">Page {page} of {totalPages}</span>
        <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as TaskCreate['phase'] })}>
                  {TASK_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskCreate['priority'] })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as TaskCreate['status'] })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              {editTask && (
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={form.actual_hours ?? ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Component Name</label>
                <input className="form-input" value={form.component_name || ''} onChange={(e) => setForm({ ...form, component_name: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.title} onClick={editTask ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : (editTask ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}