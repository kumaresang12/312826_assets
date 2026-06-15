import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  list_tasks,
  create_task,
  update_task,
  delete_task,
  update_task_status,
  assign_task,
  unassign_task,
  bulk_update_tasks,
  list_projects,
  list_users,
  list_tags,
  list_task_views,
  create_task_view
} from '../api-client';
import type {
  TaskResponse,
  TaskCreateRequest,
  TaskUpdateRequest,
  TaskBulkUpdateRequest,
  ProjectResponse,
  UserResponse,
  TagResponse,
  TaskViewResponse,
  TaskListParams,
  TaskStatus,
  TaskPriority,
  SortBy,
  SortOrder
} from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    project_id: searchParams.get('project_id') || '',
    assigned_to_id: searchParams.get('assigned_to_id') || '',
    due_date_from: searchParams.get('due_date_from') || '',
    due_date_to: searchParams.get('due_date_to') || '',
    tags: searchParams.get('tags') || '',
    sort_by: (searchParams.get('sort_by') as SortBy) || 'created_at',
    order: (searchParams.get('order') as SortOrder) || 'desc'
  });
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [tagsList, setTagsList] = useState<TagResponse[]>([]);
  const [savedViews, setSavedViews] = useState<TaskViewResponse[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [saveViewModalOpen, setSaveViewModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({
    title: '',
    description: '',
    priority: 'MEDIUM',
    status: 'DRAFT',
    project_id: '',
    assigned_to_id: '',
    due_date: '',
    estimated_hours: undefined,
    tags: []
  });
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [bulkForm, setBulkForm] = useState<Omit<TaskBulkUpdateRequest, 'task_ids'>>({});
  const [viewForm, setViewForm] = useState({ name: '', description: '', is_default: false });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = useCallback(async (pageNum: number, currentFilters: TaskListParams) => {
    setLoading(true);
    try {
      const params: TaskListParams = { ...currentFilters, page: pageNum, limit: 20 };
      const result = await list_tasks(params);
      setTasks(result.data);
      setPage(result.meta.page);
      setTotalPages(result.meta.total_pages);
      setTotal(result.meta.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [p, u, t, v] = await Promise.all([
          list_projects({ limit: 100 }),
          list_users({ limit: 100 }),
          list_tags(),
          list_task_views()
        ]);
        setProjects(p.data);
        setUsers(u.data);
        setTagsList(t.data);
        setSavedViews(v.data);
      } catch (e) {
        console.error(e);
      }
    };
    loadMeta();
  }, []);
  useEffect(() => {
    loadData(page, filters);
  }, [loadData, page, filters]);
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const newFilters = { ...filters, [key]: value };
      setFilters(newFilters);
      setPage(1);
      const params = new URLSearchParams();
      Object.entries(newFilters).forEach(([k, v]) => {
        if (v) params.set(k, String(v));
      });
      setSearchParams(params);
    }, 300);
    setDebounceTimer(timer);
    setFilters(prev => ({ ...prev, [key]: value }));
  };
  const handleSort = (key: string) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    setFilters(prev => ({ ...prev, sort_by: key as SortBy, order: newOrder as SortOrder }));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const data: TaskCreateRequest = {
        ...createForm,
        project_id: createForm.project_id || undefined,
        assigned_to_id: createForm.assigned_to_id || undefined,
        due_date: createForm.due_date || undefined,
        estimated_hours: createForm.estimated_hours || undefined
      };
      await create_task(data);
      setCreateModalOpen(false);
      setCreateForm({
        title: '',
        description: '',
        priority: 'MEDIUM',
        status: 'DRAFT',
        project_id: '',
        assigned_to_id: '',
        due_date: '',
        estimated_hours: undefined,
        tags: []
      });
      loadData(1, filters);
      showToast('Task created successfully', 'success');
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
      const data: TaskUpdateRequest = {
        ...editForm,
        project_id: editForm.project_id || undefined,
        due_date: editForm.due_date || undefined,
        estimated_hours: editForm.estimated_hours || undefined,
        actual_hours: editForm.actual_hours || undefined
      };
      await update_task(editingTask.id, data);
      setEditModalOpen(false);
      setEditingTask(null);
      loadData(page, filters);
      showToast('Task updated successfully', 'success');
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
      loadData(page, filters);
      showToast('Task deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    try {
      await update_task_status(task.id, { status: newStatus });
      loadData(page, filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAssignChange = async (task: TaskResponse, userId: string) => {
    try {
      if (userId) {
        await assign_task(task.id, { user_id: userId });
      } else {
        await unassign_task(task.id);
      }
      loadData(page, filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleBulkUpdate = async () => {
    if (selectedIds.length === 0) return;
    setSubmitting(true);
    try {
      const data: TaskBulkUpdateRequest = {
        task_ids: selectedIds,
        ...bulkForm,
        status: bulkForm.status || undefined,
        priority: bulkForm.priority || undefined,
        assigned_to_id: bulkForm.assigned_to_id || undefined,
        project_id: bulkForm.project_id || undefined,
        due_date: bulkForm.due_date || undefined
      };
      await bulk_update_tasks(data);
      setBulkModalOpen(false);
      setBulkForm({});
      setSelectedIds([]);
      loadData(page, filters);
      showToast('Tasks updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleSaveView = async () => {
    setSubmitting(true);
    try {
      await create_task_view({
        name: viewForm.name,
        description: viewForm.description || undefined,
        filters: filters as Record<string, unknown>,
        sort_by: filters.sort_by,
        sort_order: filters.order,
        is_default: viewForm.is_default
      });
      setSaveViewModalOpen(false);
      setViewForm({ name: '', description: '', is_default: false });
      const views = await list_task_views();
      setSavedViews(views.data);
      showToast('View saved successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const applyView = (view: TaskViewResponse) => {
    const viewFilters = view.filters as TaskListParams;
    setFilters({
      ...viewFilters,
      sort_by: (view.sort_by as SortBy) || 'created_at',
      order: view.sort_order || 'desc'
    });
    setPage(1);
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setEditForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      project_id: task.project_id || '',
      due_date: task.due_date ? task.due_date.slice(0, 16) : '',
      estimated_hours: task.estimated_hours ?? undefined,
      actual_hours: task.actual_hours ?? undefined,
      tags: task.tags
    });
    setEditModalOpen(true);
  };
  const getStatusClass = (status: string) => `pill pill-${status.toLowerCase().replace('_', '-')}`;
  const getPriorityClass = (priority: string) => `pill pill-${priority.toLowerCase()}`;
  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title', sortable: true },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (_, row) => (
        <select
          className="inline-select"
          value={row.status}
          onChange={e => {
            e.stopPropagation();
            handleStatusChange(row, e.target.value as TaskStatus);
          }}
          onClick={e => e.stopPropagation()}
        >
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (value) => <span className={getPriorityClass(String(value))}>{String(value)}</span>
    },
    { key: 'project_name', header: 'Project', render: (value) => value || '-' },
    {
      key: 'assigned_to_name',
      header: 'Assignee',
      render: (_, row) => (
        <select
          className="inline-select"
          value={row.assigned_to_id || ''}
          onChange={e => {
            e.stopPropagation();
            handleAssignChange(row, e.target.value);
          }}
          onClick={e => e.stopPropagation()}
        >
          <option value="">Unassigned</option>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      )
    },
    {
      key: 'due_date',
      header: 'Due Date',
      sortable: true,
      render: (value, row) => (
        <span className={row.is_overdue ? 'overdue-text' : ''}>
          {formatDate(value as string | null)}
        </span>
      )
    },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (value) => value ? <span className="pill pill-cancelled">OVERDUE</span> : '-'
    },
    {
      key: 'tags',
      header: 'Tags',
      render: (value) => {
        const tags = value as string[];
        return tags.length > 0 ? (
          <div className="flex flex-wrap">
            {tags.slice(0, 3).map(t => (
              <span key={t} className="tag" style={{ background: 'var(--color-primary-light)', color: 'var(--color-primary)' }}>
                {t}
              </span>
            ))}
            {tags.length > 3 && <span className="tag">+{tags.length - 3}</span>}
          </div>
        ) : '-';
      }
    },
    { key: 'comment_count', header: '💬', width: '60px' },
    {
      key: 'updated_at',
      header: 'Updated',
      sortable: true,
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      width: '100px',
      render: (_, row) => (
        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">{total} total tasks</p>
        </div>
        <div className="flex gap-3">
          <select
            className="filter-input"
            onChange={e => e.target.value && applyView(savedViews.find(v => v.id === e.target.value)!)}
            defaultValue=""
          >
            <option value="" disabled>Load Saved View</option>
            {savedViews.map(v => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
          <button className="btn btn-secondary" onClick={() => setSaveViewModalOpen(true)}>
            💾 Save View
          </button>
          <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
            + New Task
          </button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search tasks..."
            value={filters.search || ''}
            onChange={e => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Priority</label>
          <select
            className="filter-input"
            value={filters.priority || ''}
            onChange={e => handleFilterChange('priority', e.target.value)}
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Project</label>
          <select
            className="filter-input"
            value={filters.project_id || ''}
            onChange={e => handleFilterChange('project_id', e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Assignee</label>
          <select
            className="filter-input"
            value={filters.assigned_to_id || ''}
            onChange={e => handleFilterChange('assigned_to_id', e.target.value)}
          >
            <option value="">All Assignees</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Due From</label>
          <input
            type="date"
            className="filter-input"
            value={filters.due_date_from || ''}
            onChange={e => handleFilterChange('due_date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>Due To</label>
          <input
            type="date"
            className="filter-input"
            value={filters.due_date_to || ''}
            onChange={e => handleFilterChange('due_date_to', e.target.value)}
          />
        </div>
      </div>
      {selectedIds.length > 0 && (
        <div className="bulk-bar">
          <span className="bulk-bar-text">{selectedIds.length} tasks selected</span>
          <div className="flex gap-2">
            <button className="btn btn-secondary btn-sm" onClick={() => setSelectedIds([])}>
              Clear
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setBulkModalOpen(true)}>
              Bulk Update
            </button>
          </div>
        </div>
      )}
      <div className="card">
        <DataTable<TaskResponse>
          data={tasks}
          columns={columns}
          keyField="id"
          onRowClick={row => navigate(`/tasks/${row.id}`)}
          sortBy={filters.sort_by}
          sortOrder={filters.order}
          onSort={handleSort}
          selectable
          selectedIds={selectedIds}
          onSelectChange={setSelectedIds}
          loading={loading}
          emptyMessage="No tasks found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Page {page} of {totalPages} ({total} items)
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <button
                className="pagination-btn"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.title}
                  onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Enter task title"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Enter task description"
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={e => setCreateForm(f => ({ ...f, status: e.target.value as 'DRAFT' | 'OPEN' }))}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="OPEN">OPEN</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select
                    className="form-select"
                    value={createForm.project_id || ''}
                    onChange={e => setCreateForm(f => ({ ...f, project_id: e.target.value }))}
                  >
                    <option value="">No Project</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-select"
                    value={createForm.assigned_to_id || ''}
                    onChange={e => setCreateForm(f => ({ ...f, assigned_to_id: e.target.value }))}
                  >
                    <option value="">Unassigned</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.due_date || ''}
                    onChange={e => setCreateForm(f => ({ ...f, due_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className="form-input"
                    value={createForm.estimated_hours ?? ''}
                    onChange={e => setCreateForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <select
                  className="form-select"
                  multiple
                  value={createForm.tags || []}
                  onChange={e => {
                    const selected = Array.from(e.target.selectedOptions, opt => opt.value);
                    setCreateForm(f => ({ ...f, tags: selected }));
                  }}
                  style={{ minHeight: '80px' }}
                >
                  {tagsList.map(t => (
                    <option key={t.id} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={!createForm.title || submitting}
              >
                {submitting ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editModalOpen && editingTask && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title || ''}
                  onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || 'MEDIUM'}
                    onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select
                    className="form-select"
                    value={editForm.project_id || ''}
                    onChange={e => setEditForm(f => ({ ...f, project_id: e.target.value }))}
                  >
                    <option value="">No Project</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.due_date || ''}
                    onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className="form-input"
                    value={editForm.estimated_hours ?? ''}
                    onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  className="form-input"
                  value={editForm.actual_hours ?? ''}
                  onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <select
                  className="form-select"
                  multiple
                  value={editForm.tags || []}
                  onChange={e => {
                    const selected = Array.from(e.target.selectedOptions, opt => opt.value);
                    setEditForm(f => ({ ...f, tags: selected }));
                  }}
                  style={{ minHeight: '80px' }}
                >
                  {tagsList.map(t => (
                    <option key={t.id} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {bulkModalOpen && (
        <div className="modal-overlay" onClick={() => setBulkModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Update {selectedIds.length} Tasks</h2>
              <button className="modal-close" onClick={() => setBulkModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="text-sm text-muted mb-4">Leave fields empty to keep their current values.</p>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={bulkForm.status || ''}
                    onChange={e => setBulkForm(f => ({ ...f, status: e.target.value as TaskStatus || undefined }))}
                  >
                    <option value="">Don't change</option>
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={bulkForm.priority || ''}
                    onChange={e => setBulkForm(f => ({ ...f, priority: e.target.value as TaskPriority || undefined }))}
                  >
                    <option value="">Don't change</option>
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-select"
                    value={bulkForm.assigned_to_id || ''}
                    onChange={e => setBulkForm(f => ({ ...f, assigned_to_id: e.target.value || undefined }))}
                  >
                    <option value="">Don't change</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select
                    className="form-select"
                    value={bulkForm.project_id || ''}
                    onChange={e => setBulkForm(f => ({ ...f, project_id: e.target.value || undefined }))}
                  >
                    <option value="">Don't change</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={bulkForm.due_date || ''}
                  onChange={e => setBulkForm(f => ({ ...f, due_date: e.target.value || undefined }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBulkModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleBulkUpdate} disabled={submitting}>
                {submitting ? 'Updating...' : 'Update Tasks'}
              </button>
            </div>
          </div>
        </div>
      )}
      {saveViewModalOpen && (
        <div className="modal-overlay" onClick={() => setSaveViewModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Save Current View</h2>
              <button className="modal-close" onClick={() => setSaveViewModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">View Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={viewForm.name}
                  onChange={e => setViewForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., My High Priority Tasks"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={viewForm.description}
                  onChange={e => setViewForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Optional description"
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={viewForm.is_default}
                    onChange={e => setViewForm(f => ({ ...f, is_default: e.target.checked }))}
                  />
                  Set as default view
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSaveViewModalOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveView}
                disabled={!viewForm.name || submitting}
              >
                {submitting ? 'Saving...' : 'Save View'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}
    </div>
  );
}