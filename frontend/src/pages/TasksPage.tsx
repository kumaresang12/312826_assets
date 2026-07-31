import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_modules, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, Priority, ModuleResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const STORY_POINTS = [1, 2, 3, 5, 8, 13, 21];
export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: '',
    module_id: searchParams.get('module_id') || undefined,
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: undefined,
    assignee_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreate>({ title: '', module_id: '', priority: 'medium', description: null, assignee_id: null, story_points: null, due_date: null });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [modulesData, membersData] = await Promise.all([
          list_modules({ page_size: 100 }),
          list_team_members({ page_size: 100 }),
        ]);
        setModules(modulesData.items);
        setMembers(membersData.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadRefs();
  }, []);
  const loadTasks = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const data = await list_tasks(params);
      setTasks(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTasks(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_task(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', module_id: '', priority: 'medium', description: null, assignee_id: null, story_points: null, due_date: null });
      setToast('Task created successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!editingTask) return;
    setSaving(true);
    try {
      await update_task(editingTask.id, editForm);
      setShowEditModal(false);
      setEditingTask(null);
      setToast('Task updated successfully');
      loadTasks(filters);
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
      setToast('Task deleted successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    try {
      await update_task(task.id, { status: newStatus });
      setToast('Status updated');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setEditForm({
      title: task.title,
      description: task.description,
      module_id: task.module_id,
      assignee_id: task.assignee_id,
      status: task.status,
      priority: task.priority,
      story_points: task.story_points,
      due_date: task.due_date,
    });
    setShowEditModal(true);
  };
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      todo: 'pill-gray', in_progress: 'pill-blue', in_review: 'pill-yellow',
      completed: 'pill-green', blocked: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };
  const getPriorityPillClass = (priority: string) => {
    const map: Record<string, string> = {
      low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red',
    };
    return map[priority] || 'pill-gray';
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select
        className={`pill ${getStatusPillClass(String(v))}`}
        value={String(v)}
        onChange={(e) => { e.stopPropagation(); handleStatusChange(row, e.target.value as TaskStatus); }}
        onClick={(e) => e.stopPropagation()}
        style={{ border: 'none', cursor: 'pointer', background: 'inherit' }}
      >
        {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'story_points', header: 'Points', render: (v) => v !== null ? v : '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span>
        {v ? new Date(String(v)).toLocaleDateString() : '-'}
        {row.is_overdue && <span className="overdue-badge">Overdue</span>}
      </span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search tasks..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => setFilters((f) => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading tasks...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <div className="empty-state-text">Create your first task to get started</div>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Task</button>
          </div>
        ) : (
          <>
            <DataTable data={tasks} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {tasks.length} of {total} tasks</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={tasks.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Create Task</div>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={createForm.title} onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Module <span className="required">*</span></label>
                <select className="form-select" value={createForm.module_id} onChange={(e) => setCreateForm((f) => ({ ...f, module_id: e.target.value }))}>
                  <option value="">Select module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={createForm.assignee_id || ''} onChange={(e) => setCreateForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {members.filter((m) => m.is_active).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={createForm.priority} onChange={(e) => setCreateForm((f) => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Story Points</label>
                <select className="form-select" value={createForm.story_points ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, story_points: e.target.value ? Number(e.target.value) : null }))}>
                  <option value="">None</option>
                  {STORY_POINTS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={createForm.due_date || ''} onChange={(e) => setCreateForm((f) => ({ ...f, due_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !createForm.title || !createForm.module_id} onClick={handleCreate}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Task</div>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Module <span className="required">*</span></label>
                <select className="form-select" value={editForm.module_id || ''} onChange={(e) => setEditForm((f) => ({ ...f, module_id: e.target.value }))}>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={editForm.assignee_id || ''} onChange={(e) => setEditForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {members.filter((m) => m.is_active).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Story Points</label>
                <select className="form-select" value={editForm.story_points ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, story_points: e.target.value ? Number(e.target.value) : null }))}>
                  <option value="">None</option>
                  {STORY_POINTS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={(e) => setEditForm((f) => ({ ...f, due_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleEdit}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}