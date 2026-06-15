import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, bulk_update_task_status, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreateRequest, TaskUpdateRequest, TaskListParams, UserResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [statusMenuOpen, setStatusMenuOpen] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    status: (searchParams.get('status') as Status) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
    search: searchParams.get('search') || '',
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({
    title: '',
    description: '',
    status: 'TO_DO',
    priority: 'MEDIUM',
    assignee_id: null,
    created_by: '',
  });
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [bulkStatus, setBulkStatus] = useState<Status>('TO_DO');
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };
  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list_tasks(filters);
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filters]);
  const loadUsers = async () => {
    try {
      const res = await list_users({ is_active: true, page_size: 100 });
      setUsers(res.items);
      if (res.items.length > 0 && !createForm.created_by) {
        setCreateForm((prev) => ({ ...prev, created_by: res.items[0].id }));
      }
    } catch (e) {
      console.error('Failed to load users:', e);
    }
  };
  useEffect(() => {
    loadTasks();
  }, [loadTasks]);
  useEffect(() => {
    loadUsers();
  }, []);
  useEffect(() => {
    const handler = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchInput, page: 1 }));
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    const params = new URLSearchParams();
    if (newFilters.status) params.set('status', newFilters.status);
    if (newFilters.priority) params.set('priority', newFilters.priority);
    if (newFilters.assignee_id) params.set('assignee_id', newFilters.assignee_id);
    if (newFilters.search) params.set('search', newFilters.search);
    setSearchParams(params);
  };
  const handleSort = (key: string) => {
    setFilters((prev) => ({
      ...prev,
      sort_by: key as TaskListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };
  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };
  const handleCreate = async () => {
    if (!createForm.title.trim()) {
      showToast('Title is required', 'error');
      return;
    }
    if (!createForm.created_by) {
      showToast('Please select a creator', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await create_task(createForm);
      showToast('Task created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        status: 'TO_DO',
        priority: 'MEDIUM',
        assignee_id: null,
        created_by: users[0]?.id || '',
      });
      loadTasks();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingTask) return;
    setSubmitting(true);
    try {
      await update_task(editingTask.id, editForm);
      showToast('Task updated successfully', 'success');
      setEditingTask(null);
      loadTasks();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      showToast('Task deleted successfully', 'success');
      loadTasks();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (task: TaskResponse, newStatus: Status) => {
    setStatusMenuOpen(null);
    try {
      await update_task(task.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadTasks();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleBulkUpdate = async () => {
    if (selectedIds.size === 0) return;
    setSubmitting(true);
    try {
      const res = await bulk_update_task_status({ task_ids: Array.from(selectedIds), status: bulkStatus });
      showToast(`Updated ${res.updated_count} tasks`, 'success');
      setShowBulkModal(false);
      setSelectedIds(new Set());
      loadTasks();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setEditForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee_id,
    });
  };
  const getStatusPillClass = (status: Status) => {
    switch (status) {
      case 'TO_DO': return 'pill-todo';
      case 'IN_PROGRESS': return 'pill-inprogress';
      case 'DONE': return 'pill-done';
      default: return '';
    }
  };
  const getPriorityPillClass = (priority: Priority) => {
    switch (priority) {
      case 'HIGH': return 'pill-high';
      case 'MEDIUM': return 'pill-medium';
      case 'LOW': return 'pill-low';
      default: return '';
    }
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title', sortable: true, render: (_, row) => (
      <div style={{ fontWeight: 500 }}>{row.title}</div>
    )},
    { key: 'status', header: 'Status', sortable: true, render: (_, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusPillClass(row.status)}`} onClick={() => setStatusMenuOpen(statusMenuOpen === row.id ? null : row.id)}>
          {row.status.replace('_', ' ')}
        </span>
        {statusMenuOpen === row.id && (
          <div className="status-menu">
            {STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-menu-item" onClick={() => handleStatusChange(row, s)}>
                <span className={`pill ${getStatusPillClass(s)}`}>{s.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', sortable: true, render: (_, row) => (
      <span className={`pill ${getPriorityPillClass(row.priority)}`}>{row.priority}</span>
    )},
    { key: 'assignee_id', header: 'Assignee', render: (_, row) => (
      row.assignee ? (
        <div className="user-cell">
          <div className="avatar">{row.assignee.avatar_url ? <img src={row.assignee.avatar_url} alt="" /> : row.assignee.name.charAt(0).toUpperCase()}</div>
          <span>{row.assignee.name}</span>
        </div>
      ) : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
    )},
    { key: 'created_by', header: 'Created By', render: (_, row) => (
      row.creator ? (
        <div className="user-cell">
          <div className="avatar">{row.creator.avatar_url ? <img src={row.creator.avatar_url} alt="" /> : row.creator.name.charAt(0).toUpperCase()}</div>
          <span>{row.creator.name}</span>
        </div>
      ) : <span style={{ color: 'var(--text-muted)' }}>—</span>
    )},
    { key: 'created_at', header: 'Created', sortable: true, render: (v) => formatDate(String(v)) },
    { key: 'updated_at', header: 'Updated', sortable: true, render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/tasks/${row.id}`)} title="View">👁️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">Manage and track all your tasks</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={loadTasks}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Task</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="search-input">
          <span className="search-icon">🔍</span>
          <input type="text" placeholder="Search tasks..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => handleFilterChange('assignee_id', e.target.value)}>
          <option value="">All Assignees</option>
          <option value="unassigned">Unassigned</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>
      {selectedIds.size > 0 && (
        <div className="bulk-actions">
          <span className="bulk-count">{selectedIds.size} selected</span>
          <button className="btn btn-secondary" onClick={() => setShowBulkModal(true)}>Update Status</button>
          <button className="btn btn-ghost" onClick={() => setSelectedIds(new Set())}>Clear</button>
        </div>
      )}
      <div className="card">
        <DataTable
          data={tasks}
          columns={columns}
          loading={loading}
          sortBy={filters.sort_by}
          sortOrder={filters.order}
          onSort={handleSort}
          selectable
          selectedIds={selectedIds}
          onSelectChange={(id, checked) => {
            const newSet = new Set(selectedIds);
            if (checked) newSet.add(id);
            else newSet.delete(id);
            setSelectedIds(newSet);
          }}
          onSelectAll={(checked) => {
            if (checked) setSelectedIds(new Set(tasks.map((t) => t.id)));
            else setSelectedIds(new Set());
          }}
          getRowId={(row) => row.id}
        />
        {!loading && tasks.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {(filters.page! - 1) * filters.page_size! + 1} to {Math.min(filters.page! * filters.page_size!, total)} of {total}
            </div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => handlePageChange(filters.page! - 1)}>Prev</button>
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const page = i + 1;
                return (
                  <button key={page} className={`pagination-btn ${filters.page === page ? 'active' : ''}`} onClick={() => handlePageChange(page)}>
                    {page}
                  </button>
                );
              })}
              {totalPages > 5 && <span style={{ padding: '8px' }}>...</span>}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => handlePageChange(filters.page! + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} placeholder="Enter task title" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} placeholder="Enter task description" />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={createForm.status} onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input" value={createForm.assignee_id || ''} onChange={(e) => setCreateForm({ ...createForm, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Created By <span className="required">*</span></label>
                <select className="form-input" value={createForm.created_by} onChange={(e) => setCreateForm({ ...createForm, created_by: e.target.value })}>
                  <option value="">Select creator</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create Task'}</button>
            </div>
          </div>
        </div>
      )}
      {editingTask && (
        <div className="modal-overlay" onClick={() => setEditingTask(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setEditingTask(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input" value={editForm.assignee_id || ''} onChange={(e) => setEditForm({ ...editForm, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingTask(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Status</h2>
              <button className="modal-close" onClick={() => setShowBulkModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 16 }}>Update status for {selectedIds.size} selected task(s)</p>
              <div className="form-group">
                <label className="form-label">New Status</label>
                <select className="form-input" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value as Status)}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkUpdate} disabled={submitting}>{submitting ? 'Updating...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}