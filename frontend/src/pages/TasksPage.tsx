import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_tasks, get_users, get_categories, create_task, update_task, delete_task, update_task_status, assign_task, bulk_assign_tasks, bulk_update_status } from '../api-client';
import type { TaskResponse, TaskCreateRequest, TaskUpdateRequest, UserResponse, CategoryResponse, TaskListParams, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [showBulkAssignDropdown, setShowBulkAssignDropdown] = useState(false);
  const [showBulkStatusDropdown, setShowBulkStatusDropdown] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    status: searchParams.getAll('status').length ? searchParams.getAll('status') : [],
    priority: searchParams.getAll('priority').length ? searchParams.getAll('priority') : [],
    assignee_id: searchParams.get('assignee_id') || '',
    category_id: searchParams.get('category_id') || '',
    due_date_from: searchParams.get('due_date_from') || '',
    due_date_to: searchParams.get('due_date_to') || '',
    is_overdue: searchParams.get('is_overdue') === 'true' ? true : undefined,
    sort_by: (searchParams.get('sort_by') as TaskListParams['sort_by']) || 'created_at',
    order: (searchParams.get('order') as TaskListParams['order']) || 'desc',
    page: 1,
    page_size: 20,
  });
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [assignDropdown, setAssignDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreateRequest>({ title: '', priority: 'medium', status: 'pending', tags: [] });
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [tagInput, setTagInput] = useState('');
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await get_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [u, c] = await Promise.all([get_users({ page_size: 100 }), get_categories({ page_size: 100 })]);
        setUsers(u.items);
        setCategories(c.items);
      } catch (e) { setToast((e as Error).message); }
    };
    loadData();
  }, []);
  useEffect(() => { loadTasks(filters); }, [filters, loadTasks]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: unknown) => {
    setFilters(f => ({ ...f, [key]: value, page: 1 }));
  };
  const handleMultiSelectToggle = (key: 'status' | 'priority', value: string) => {
    setFilters(f => {
      const current = f[key] as string[] || [];
      const newVal = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
      return { ...f, [key]: newVal, page: 1 };
    });
  };
  const clearFilters = () => {
    setFilters({ search: '', status: [], priority: [], assignee_id: '', category_id: '', due_date_from: '', due_date_to: '', is_overdue: undefined, sort_by: 'created_at', order: 'desc', page: 1, page_size: 20 });
    setSearchParams({});
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as TaskListParams['sort_by'],
      order: f.sort_by === key && f.order === 'desc' ? 'asc' : 'desc',
    }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const handleCreate = async () => {
    try {
      await create_task(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', priority: 'medium', status: 'pending', tags: [] });
      setToast('Task created successfully');
      loadTasks(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleEdit = async () => {
    if (!editingTask) return;
    try {
      await update_task(editingTask.id, editForm);
      setShowEditModal(false);
      setEditingTask(null);
      setToast('Task updated successfully');
      loadTasks(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted successfully');
      loadTasks(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (taskId: string, status: Status) => {
    try {
      await update_task_status(taskId, { status });
      setStatusDropdown(null);
      setToast('Status updated');
      loadTasks(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAssign = async (taskId: string, assigneeId: string) => {
    try {
      await assign_task(taskId, { assignee_id: assigneeId });
      setAssignDropdown(null);
      setToast('Task assigned');
      loadTasks(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleBulkAssign = async (assigneeId: string) => {
    try {
      await bulk_assign_tasks({ task_ids: Array.from(selectedIds), assignee_id: assigneeId });
      setSelectedIds(new Set());
      setShowBulkAssignDropdown(false);
      setToast('Tasks assigned');
      loadTasks(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleBulkStatus = async (status: Status) => {
    try {
      await bulk_update_status({ task_ids: Array.from(selectedIds), status });
      setSelectedIds(new Set());
      setShowBulkStatusDropdown(false);
      setToast('Status updated for selected tasks');
      loadTasks(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEditModal = (task: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTask(task);
    setEditForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      due_date: task.due_date,
      assignee_id: task.assignee_id,
      category_id: task.category_id,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      tags: task.tags,
    });
    setShowEditModal(true);
  };
  const addTag = (form: 'create' | 'edit') => {
    if (!tagInput.trim()) return;
    if (form === 'create') {
      setCreateForm(f => ({ ...f, tags: [...(f.tags || []), tagInput.trim()] }));
    } else {
      setEditForm(f => ({ ...f, tags: [...(f.tags || []), tagInput.trim()] }));
    }
    setTagInput('');
  };
  const removeTag = (form: 'create' | 'edit', index: number) => {
    if (form === 'create') {
      setCreateForm(f => ({ ...f, tags: (f.tags || []).filter((_, i) => i !== index) }));
    } else {
      setEditForm(f => ({ ...f, tags: (f.tags || []).filter((_, i) => i !== index) }));
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID', sortable: true },
    { key: 'title', header: 'Title', sortable: true, render: (_, row) => <span style={{ fontWeight: 500 }}>{row.title}</span> },
    { key: 'priority', header: 'Priority', sortable: true, render: (_, row) => <span className={`pill priority-${row.priority}`}>{row.priority}</span> },
    { key: 'status', header: 'Status', sortable: true, render: (_, row) => (
      <div className="dropdown" onClick={e => e.stopPropagation()}>
        <span className={`pill status-${row.status} clickable`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{row.status.replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="dropdown-menu">
            {STATUS_OPTIONS.map(s => <button key={s} className="dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'assignee', header: 'Assignee', render: (_, row) => (
      <div className="dropdown" onClick={e => e.stopPropagation()}>
        <div className="user-cell clickable" onClick={() => setAssignDropdown(assignDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
          <div className="avatar">{row.assignee?.avatar_url ? <img src={row.assignee.avatar_url} alt="" /> : (row.assignee?.full_name?.charAt(0) || '?')}</div>
          <span>{row.assignee?.full_name || 'Unassigned'}</span>
        </div>
        {assignDropdown === row.id && (
          <div className="dropdown-menu">
            {users.map(u => <button key={u.id} className="dropdown-item" onClick={() => handleAssign(row.id, u.id)}>{u.full_name}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'category', header: 'Category', render: (_, row) => row.category ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div className="color-swatch" style={{ background: row.category.color }} />
        <span>{row.category.name}</span>
      </div>
    ) : '-' },
    { key: 'due_date', header: 'Due Date', sortable: true, render: (_, row) => row.due_date ? (
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {new Date(row.due_date).toLocaleDateString()}
        {row.is_overdue && <span className="overdue-icon" title="Overdue">⚠️</span>}
      </span>
    ) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
        <button className="btn-icon" onClick={e => openEditModal(row, e)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">{total} tasks total</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search tasks..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="multi-select">
            <div className="multi-select-trigger" tabIndex={0}>
              {(filters.status as string[])?.length ? (filters.status as string[]).map(s => (
                <span key={s} className="multi-select-chip">{s.replace('_', ' ')}<button onClick={() => handleMultiSelectToggle('status', s)}>×</button></span>
              )) : <span style={{ color: 'var(--text-muted)' }}>Select status...</span>}
            </div>
            <div className="multi-select-dropdown">
              {STATUS_OPTIONS.map(s => (
                <div key={s} className={`multi-select-option ${(filters.status as string[])?.includes(s) ? 'selected' : ''}`} onClick={() => handleMultiSelectToggle('status', s)}>
                  <input type="checkbox" checked={(filters.status as string[])?.includes(s) || false} onChange={() => {}} />
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <div className="multi-select">
            <div className="multi-select-trigger" tabIndex={0}>
              {(filters.priority as string[])?.length ? (filters.priority as string[]).map(p => (
                <span key={p} className="multi-select-chip">{p}<button onClick={() => handleMultiSelectToggle('priority', p)}>×</button></span>
              )) : <span style={{ color: 'var(--text-muted)' }}>Select priority...</span>}
            </div>
            <div className="multi-select-dropdown">
              {PRIORITY_OPTIONS.map(p => (
                <div key={p} className={`multi-select-option ${(filters.priority as string[])?.includes(p) ? 'selected' : ''}`} onClick={() => handleMultiSelectToggle('priority', p)}>
                  <input type="checkbox" checked={(filters.priority as string[])?.includes(p) || false} onChange={() => {}} />
                  {p}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select className="select" value={filters.assignee_id || ''} onChange={e => handleFilterChange('assignee_id', e.target.value)}>
            <option value="">All assignees</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select className="select" value={filters.category_id || ''} onChange={e => handleFilterChange('category_id', e.target.value)}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input type="date" className="input" value={filters.due_date_from || ''} onChange={e => handleFilterChange('due_date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input type="date" className="input" value={filters.due_date_to || ''} onChange={e => handleFilterChange('due_date_to', e.target.value)} />
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <label className="checkbox-wrapper">
            <input type="checkbox" checked={filters.is_overdue || false} onChange={e => handleFilterChange('is_overdue', e.target.checked ? true : undefined)} />
            <span>Overdue only</span>
          </label>
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
        </div>
      </div>
      {selectedIds.size > 0 && (
        <div className="bulk-actions-bar">
          <span className="selected-count">{selectedIds.size} selected</span>
          <div className="dropdown">
            <button className="btn btn-secondary" onClick={() => setShowBulkAssignDropdown(!showBulkAssignDropdown)}>Assign</button>
            {showBulkAssignDropdown && (
              <div className="dropdown-menu">
                {users.map(u => <button key={u.id} className="dropdown-item" onClick={() => handleBulkAssign(u.id)}>{u.full_name}</button>)}
              </div>
            )}
          </div>
          <div className="dropdown">
            <button className="btn btn-secondary" onClick={() => setShowBulkStatusDropdown(!showBulkStatusDropdown)}>Change Status</button>
            {showBulkStatusDropdown && (
              <div className="dropdown-menu">
                {STATUS_OPTIONS.map(s => <button key={s} className="dropdown-item" onClick={() => handleBulkStatus(s)}>{s.replace('_', ' ')}</button>)}
              </div>
            )}
          </div>
          <button className="btn btn-secondary" onClick={() => setSelectedIds(new Set())}>Clear Selection</button>
        </div>
      )}
      <DataTable<TaskResponse>
        data={tasks}
        columns={columns}
        keyField="id"
        onRowClick={row => navigate(`/tasks/${row.id}`)}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        sortBy={filters.sort_by}
        sortOrder={filters.order}
        onSort={handleSort}
        loading={loading}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Page {page} of {totalPages} ({total} items)</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
            })}
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={createForm.priority} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={createForm.status} onChange={e => setCreateForm(f => ({ ...f, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="datetime-local" className="form-input" value={createForm.due_date || ''} onChange={e => setCreateForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={createForm.estimated_hours || ''} onChange={e => setCreateForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={createForm.assignee_id || ''} onChange={e => setCreateForm(f => ({ ...f, assignee_id: e.target.value || undefined }))}>
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={createForm.category_id || ''} onChange={e => setCreateForm(f => ({ ...f, category_id: e.target.value || undefined }))}>
                    <option value="">No category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input type="text" className="form-input" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag('create'))} placeholder="Add tag..." />
                  <button type="button" className="btn btn-secondary" onClick={() => addTag('create')}>Add</button>
                </div>
                <div className="tags-container">
                  {(createForm.tags || []).map((tag, i) => (
                    <span key={i} className="tag">{tag}<button className="tag-remove" onClick={() => removeTag('create', i)}>×</button></span>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.title.trim()}>Create Task</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="datetime-local" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={editForm.assignee_id || ''} onChange={e => setEditForm(f => ({ ...f, assignee_id: e.target.value || undefined }))}>
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={editForm.category_id || ''} onChange={e => setEditForm(f => ({ ...f, category_id: e.target.value || undefined }))}>
                  <option value="">No category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input type="text" className="form-input" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag('edit'))} placeholder="Add tag..." />
                  <button type="button" className="btn btn-secondary" onClick={() => addTag('edit')}>Add</button>
                </div>
                <div className="tags-container">
                  {(editForm.tags || []).map((tag, i) => (
                    <span key={i} className="tag">{tag}<button className="tag-remove" onClick={() => removeTag('edit', i)}>×</button></span>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}