import { useState, useEffect } from 'react';
import { get_tasks, create_task, update_task, delete_task, toggle_task_completion, get_categories } from '../api-client';
import type { TaskResponse, TaskListParams, TaskCreateRequest, TaskUpdateRequest, CategoryResponse, Priority, SortBy, Order } from '../types';
import { PRIORITY_OPTIONS, STATUS_OPTIONS, SORT_BY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ status: 'all', page: 1, limit: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({ title: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; task?: TaskResponse } | null>(null);
  useEffect(() => {
    loadCategories();
  }, []);
  useEffect(() => {
    loadTasks();
  }, [filters]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const dueTo = params.get('due_date_to');
    if (status || dueTo) {
      setFilters(prev => ({
        ...prev,
        status: status || prev.status,
        due_date_to: dueTo || prev.due_date_to
      }));
    }
  }, []);
  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (e) {
      console.error(e);
    }
  };
  const loadTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { ...filters };
      if (params.status === 'all') delete params.status;
      const data = await get_tasks(params);
      setTasks(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (key: string) => {
    const newOrder: Order = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    setFilters(prev => ({ ...prev, sort_by: key as SortBy, order: newOrder }));
  };
  const handleToggleComplete = async (task: TaskResponse) => {
    try {
      const updated = await toggle_task_completion(task.id, !task.completed);
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.title.trim()) return;
    setSaving(true);
    try {
      const created = await create_task(createForm);
      setTasks(prev => [created, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ title: '', priority: 'medium' });
      setToast({ message: 'Task created successfully' });
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = (task: TaskResponse) => {
    setSelectedTask(task);
    setEditForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      due_date: task.due_date,
      completed: task.completed,
      category_id: task.category_id
    });
    setShowEditModal(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    setSaving(true);
    try {
      const updated = await update_task(selectedTask.id, editForm);
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setShowEditModal(false);
      setSelectedTask(null);
      setToast({ message: 'Task updated successfully' });
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(task.id);
      setTasks(prev => prev.filter(t => t.id !== task.id));
      setToast({ message: 'Task deleted', task });
      setTimeout(() => setToast(null), 5000);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const handleUndo = async () => {
    if (!toast?.task) return;
    try {
      const restored = await create_task({
        title: toast.task.title,
        description: toast.task.description || undefined,
        priority: toast.task.priority,
        due_date: toast.task.due_date,
        category_id: toast.task.category_id
      });
      setTasks(prev => [restored, ...prev]);
      setToast(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString();
  };
  const columns: Column<TaskResponse>[] = [
    {
      key: 'completed',
      header: '',
      render: (_, row) => (
        <input
          type="checkbox"
          className="checkbox"
          checked={row.completed}
          onChange={() => handleToggleComplete(row)}
        />
      )
    },
    { key: 'title', header: 'Title', sortable: true, render: (_, row) => <span className="task-title">{row.title}</span> },
    {
      key: 'category',
      header: 'Category',
      render: (_, row) => row.category ? (
        <span className="category-pill" style={{ backgroundColor: row.category.color }}>{row.category.name}</span>
      ) : <span style={{ color: 'var(--color-gray-400)' }}>-</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (_, row) => <span className={`pill pill-${row.priority}`}>{row.priority}</span>
    },
    {
      key: 'due_date',
      header: 'Due Date',
      sortable: true,
      render: (_, row) => (
        <span className={`due-date ${row.is_overdue ? 'overdue' : ''}`}>{formatDate(row.due_date)}</span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3,6 5,6 21,6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
            </svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Task
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search tasks..."
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || 'all'}
            onChange={e => setFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))}
          >
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="filter-select"
            value={filters.priority || ''}
            onChange={e => setFilters(prev => ({ ...prev, priority: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input
            type="date"
            className="filter-input"
            value={filters.due_date_from || ''}
            onChange={e => setFilters(prev => ({ ...prev, due_date_from: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input
            type="date"
            className="filter-input"
            value={filters.due_date_to || ''}
            onChange={e => setFilters(prev => ({ ...prev, due_date_to: e.target.value || undefined, page: 1 }))}
          />
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading tasks...</div>
        ) : (
          <>
            <DataTable
              data={tasks}
              columns={columns}
              sortBy={filters.sort_by}
              order={filters.order}
              onSort={handleSort}
              rowClassName={row => row.completed ? 'completed' : ''}
              emptyMessage="No tasks found"
            />
            {totalPages > 1 && (
              <div className="pagination">
                <div className="pagination-info">
                  Showing {tasks.length} of {total} tasks
                </div>
                <div className="pagination-controls">
                  <button
                    className="pagination-btn"
                    disabled={page === 1}
                    onClick={() => setFilters(prev => ({ ...prev, page: page - 1 }))}
                  >
                    Previous
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                    if (pageNum > totalPages) return null;
                    return (
                      <button
                        key={pageNum}
                        className={`pagination-btn ${pageNum === page ? 'active' : ''}`}
                        onClick={() => setFilters(prev => ({ ...prev, page: pageNum }))}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    className="pagination-btn"
                    disabled={page === totalPages}
                    onClick={() => setFilters(prev => ({ ...prev, page: page + 1 }))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={e => setCreateForm({ ...createForm, title: e.target.value })}
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={e => setCreateForm({ ...createForm, priority: e.target.value as Priority })}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.due_date ? createForm.due_date.slice(0, 16) : ''}
                    onChange={e => setCreateForm({ ...createForm, due_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={createForm.category_id || ''}
                    onChange={e => setCreateForm({ ...createForm, category_id: e.target.value || null })}
                  >
                    <option value="">No Category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority}
                    onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.due_date ? editForm.due_date.slice(0, 16) : ''}
                    onChange={e => setEditForm({ ...editForm, due_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={editForm.category_id || ''}
                    onChange={e => setEditForm({ ...editForm, category_id: e.target.value || null })}
                  >
                    <option value="">No Category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <div className="form-checkbox-group">
                    <input
                      type="checkbox"
                      id="completed"
                      className="checkbox"
                      checked={editForm.completed || false}
                      onChange={e => setEditForm({ ...editForm, completed: e.target.checked })}
                    />
                    <label htmlFor="completed">Mark as completed</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast">
          <span>{toast.message}</span>
          {toast.task && (
            <button className="toast-btn" onClick={handleUndo}>Undo</button>
          )}
        </div>
      )}
    </div>
  );
}