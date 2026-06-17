import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_tasks, create_task, update_task, delete_task, update_task_status, list_team_members, list_projects, list_tags } from '../api-client';
import { TaskResponse, TaskCreateRequest, TaskUpdateRequest, TaskListParams, TeamMemberResponse, ProjectResponse, TaskStatus, TaskPriority, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: (searchParams.get('priority') as TaskPriority) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
    project_id: searchParams.get('project_id') || undefined,
    tag: searchParams.getAll('tag').length ? searchParams.getAll('tag') : undefined,
    due_before: searchParams.get('due_before') || undefined,
    due_after: searchParams.get('due_after') || undefined,
    sort_by: (searchParams.get('sort_by') as TaskListParams['sort_by']) || 'created_at',
    order: (searchParams.get('order') as 'asc' | 'desc') || 'desc',
    page: Number(searchParams.get('page')) || 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreateRequest>({ title: '', status: 'todo', priority: 'medium', tags: [] });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [statusMenuOpen, setStatusMenuOpen] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [tm, pr, tg] = await Promise.all([
          list_team_members({ page_size: 100 }),
          list_projects({ page_size: 100 }),
          list_tags(),
        ]);
        setTeamMembers(tm.items);
        setProjects(pr.items);
        setAvailableTags(tg.items);
      } catch (e) {
        console.error('Failed to load dropdowns', e);
      }
    };
    loadDropdowns();
  }, []);
  useEffect(() => {
    loadTasks(filters);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v === undefined || v === '' || v === null) return;
      if (Array.isArray(v)) { v.forEach(item => params.append(k, item)); }
      else { params.set(k, String(v)); }
    });
    setSearchParams(params, { replace: true });
  }, [filters, loadTasks, setSearchParams]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: string | string[] | undefined) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handleTagFilterChange = (tag: string, checked: boolean) => {
    const currentTags = filters.tag || [];
    const newTags = checked ? [...currentTags, tag] : currentTags.filter(t => t !== tag);
    setFilters(f => ({ ...f, tag: newTags.length ? newTags : undefined, page: 1 }));
  };
  const clearFilters = () => {
    setFilters({ sort_by: 'created_at', order: 'desc', page: 1, page_size: 20 });
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as TaskListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', status: 'todo', priority: 'medium', tags: [] });
    setModalOpen(true);
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee_id,
      project_id: task.project_id,
      due_date: task.due_date,
      tags: task.tags || [],
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.title.trim()) {
      showToast('Title is required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, form as TaskUpdateRequest);
        setTasks(tasks.map(t => (t.id === updated.id ? updated : t)));
        showToast('Task updated', 'success');
      } else {
        const created = await create_task(form);
        setTasks([created, ...tasks]);
        setTotal(t => t + 1);
        showToast('Task created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(task.id);
      setTasks(tasks.filter(t => t.id !== task.id));
      setTotal(t => t - 1);
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (task: TaskResponse, status: TaskStatus) => {
    setStatusMenuOpen(null);
    try {
      const updated = await update_task_status(task.id, status);
      setTasks(tasks.map(t => (t.id === updated.id ? updated : t)));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const input = e.currentTarget;
      const value = input.value.trim();
      if (value && !(form.tags || []).includes(value)) {
        setForm(f => ({ ...f, tags: [...(f.tags || []), value] }));
      }
      input.value = '';
    }
  };
  const removeTag = (tag: string) => {
    setForm(f => ({ ...f, tags: (f.tags || []).filter(t => t !== tag) }));
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID', sortable: false },
    { key: 'title', header: 'Title', sortable: true },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (_, row) => (
        <div className="status-dropdown">
          <button
            className={`pill pill-${row.status}`}
            onClick={(e) => { e.stopPropagation(); setStatusMenuOpen(statusMenuOpen === row.id ? null : row.id); }}
          >
            {row.status.replace('_', ' ')}
          </button>
          {statusMenuOpen === row.id && (
            <div className="status-menu">
              {TASK_STATUS_OPTIONS.map(s => (
                <button
                  key={s}
                  className="status-option"
                  onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}
                >
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>,
    },
    {
      key: 'assignee_name',
      header: 'Assignee',
      render: (_, row) => (
        <div className="assignee-cell">
          {row.assignee_name ? (
            <>
              <span className="avatar">{row.assignee_name.charAt(0).toUpperCase()}</span>
              <span>{row.assignee_name}</span>
            </>
          ) : (
            <span className="text-muted">Unassigned</span>
          )}
        </div>
      ),
    },
    { key: 'project_name', header: 'Project', render: (val) => val ? String(val) : <span className="text-muted">—</span> },
    {
      key: 'due_date',
      header: 'Due Date',
      sortable: true,
      render: (_, row) => row.due_date ? (
        <span className={row.is_overdue ? 'text-overdue' : ''}>{row.due_date}</span>
      ) : <span className="text-muted">—</span>,
    },
    {
      key: 'tags',
      header: 'Tags',
      render: (_, row) => {
        const tags = row.tags || [];
        const visible = tags.slice(0, 3);
        const overflow = tags.length - 3;
        return (
          <div className="tags-cell">
            {visible.map(t => <span key={t} className="tag">{t}</span>)}
            {overflow > 0 && <span className="tag-overflow">+{overflow}</span>}
          </div>
        );
      },
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search tasks..."
            defaultValue={filters.search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value as TaskStatus)}
          >
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="filter-select"
            value={filters.priority || ''}
            onChange={e => handleFilterChange('priority', e.target.value as TaskPriority)}
          >
            <option value="">All Priorities</option>
            {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select
            className="filter-select"
            value={filters.assignee_id || ''}
            onChange={e => handleFilterChange('assignee_id', e.target.value)}
          >
            <option value="">All Assignees</option>
            {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-select"
            value={filters.project_id || ''}
            onChange={e => handleFilterChange('project_id', e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Tags</label>
          <select
            className="filter-select"
            value=""
            onChange={e => {
              if (e.target.value) handleTagFilterChange(e.target.value, true);
            }}
          >
            <option value="">Add tag filter...</option>
            {availableTags.filter(t => !(filters.tag || []).includes(t)).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due After</label>
          <input
            type="date"
            className="filter-input"
            value={filters.due_after || ''}
            onChange={e => handleFilterChange('due_after', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due Before</label>
          <input
            type="date"
            className="filter-input"
            value={filters.due_before || ''}
            onChange={e => handleFilterChange('due_before', e.target.value)}
          />
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
        </div>
      </div>
      {(filters.tag || []).length > 0 && (
        <div style={{ marginBottom: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(filters.tag || []).map(t => (
            <span key={t} className="tag-chip">
              {t}
              <button className="tag-chip-remove" onClick={() => handleTagFilterChange(t, false)}>×</button>
            </span>
          ))}
        </div>
      )}
      <div className="card">
        {!loading && tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">No tasks yet</div>
            <div className="empty-text">Create your first task to get started</div>
            <button className="btn btn-primary" onClick={openCreateModal}>Create your first task</button>
          </div>
        ) : (
          <>
            <DataTable
              data={tasks}
              columns={columns}
              loading={loading}
              onRowClick={row => navigate(`/tasks/${row.id}`)}
              sortBy={filters.sort_by}
              order={filters.order}
              onSort={handleSort}
            />
            <div className="pagination">
              <div className="pagination-info">
                Showing {tasks.length} of {total} tasks
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span style={{ padding: '6px 12px' }}>
                  Page {filters.page} of {totalPages}
                </span>
                <button
                  className="pagination-btn"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Task title"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Task description"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'todo'}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}
                  >
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority || 'medium'}
                    onChange={e => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
                  >
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-select"
                    value={form.assignee_id || ''}
                    onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select
                    className="form-select"
                    value={form.project_id || ''}
                    onChange={e => setForm(f => ({ ...f, project_id: e.target.value || null }))}
                  >
                    <option value="">No project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <div className="tag-input-wrapper">
                  {(form.tags || []).map(t => (
                    <span key={t} className="tag-chip">
                      {t}
                      <button type="button" className="tag-chip-remove" onClick={() => removeTag(t)}>×</button>
                    </span>
                  ))}
                  <input
                    type="text"
                    className="tag-input"
                    placeholder="Type and press Enter"
                    onKeyDown={handleTagInput}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : editingTask ? 'Update Task' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}