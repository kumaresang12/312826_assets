import { useState, useEffect } from 'react';
import { list_tasks, list_components, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreateRequest, TaskUpdateRequest, TaskListParams, ComponentResponse, TaskStatus, Priority } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [items, setItems] = useState<TaskResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({ title: '', component_id: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadComponents();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error('Failed to load components', e);
    }
  };
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_tasks(filters);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilters(prev => ({ ...prev, search: value, page: 1 })), 300);
    setSearchDebounce(t);
  };
  const handleSort = (key: keyof TaskResponse) => {
    const sortableKeys = ['title', 'priority', 'due_date', 'created_at', 'status'];
    if (!sortableKeys.includes(String(key))) return;
    setFilters(prev => ({
      ...prev,
      sort_by: String(key),
      order: prev.sort_by === String(key) && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_task(createForm);
      setShowCreate(false);
      setCreateForm({ title: '', component_id: '', priority: 'medium' });
      setToast('Task created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (item: TaskResponse) => {
    setEditItem(item);
    setEditForm({ title: item.title, description: item.description || '', status: item.status, priority: item.priority, assignee: item.assignee || '', due_date: item.due_date || '', estimated_hours: item.estimated_hours ?? undefined, actual_hours: item.actual_hours ?? undefined });
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_task(editItem.id, editForm);
      setEditItem(null);
      setToast('Task updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', completed: 'pill-green' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: Priority) => {
    const colors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title', sortable: true },
    { key: 'component_name', header: 'Component' },
    { key: 'status', header: 'Status', sortable: true, render: (_, row) => getStatusPill(row.status) },
    { key: 'priority', header: 'Priority', sortable: true, render: (_, row) => getPriorityPill(row.priority) },
    { key: 'assignee', header: 'Assignee', render: v => String(v || '-') },
    { key: 'due_date', header: 'Due Date', sortable: true, render: (_, row) => (
      <span>
        {row.due_date ? new Date(row.due_date).toLocaleDateString() : '-'}
        {row.is_overdue && <span className="overdue-badge" style={{ marginLeft: '0.5rem' }}>Overdue</span>}
      </span>
    )},
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by title..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters(prev => ({ ...prev, component_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(prev => ({ ...prev, priority: e.target.value as Priority || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <input type="text" className="filter-input" placeholder="Assignee..." onChange={e => setFilters(prev => ({ ...prev, assignee: e.target.value || undefined, page: 1 }))} />
      </div>
      {loading ? (
        <div className="card">Loading tasks...</div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>No tasks found.</p>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create your first task</button>
        </div>
      ) : (
        <div className="table-container">
          <DataTable<TaskResponse> data={items} columns={columns} onSort={handleSort} sortBy={filters.sort_by} sortOrder={filters.order} />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total} tasks</span>
            <div className="pagination-btns">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </div>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Task</h3>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={createForm.title} onChange={e => setCreateForm({ ...createForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={createForm.component_id} onChange={e => setCreateForm({ ...createForm, component_id: e.target.value })}>
                  <option value="">Select a component...</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={createForm.priority || 'medium'} onChange={e => setCreateForm({ ...createForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={createForm.assignee || ''} onChange={e => setCreateForm({ ...createForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={createForm.due_date || ''} onChange={e => setCreateForm({ ...createForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" value={createForm.estimated_hours || ''} onChange={e => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.title || !createForm.component_id}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Task</h3>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm({ ...editForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" min="0" value={editForm.actual_hours ?? ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}