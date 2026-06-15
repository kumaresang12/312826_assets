import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_tasks, create_task, update_task, delete_task, bulk_update_task_status, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreateRequest, TaskUpdateRequest, TaskListParams, TeamMemberResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

const TasksPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<TaskListParams>({
    status: (searchParams.get('status') as Status) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
    search: '',
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [formData, setFormData] = useState<TaskCreateRequest>({ title: '', description: '', status: 'TO_DO', priority: 'MEDIUM', assignee_id: null, created_by: '' });
  const [updateFormData, setUpdateFormData] = useState<TaskUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ is_active: true, page_size: 100 });
      setTeamMembers(data.items);
    } catch (e) {
      console.error('Failed to load team members:', e);
    }
  };

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const cleanParams = { ...params };
      if (cleanParams.assignee_id === 'unassigned') {
        delete cleanParams.assignee_id;
      }
      const data = await list_tasks(cleanParams);
      let items = data.items;
      if (params.assignee_id === 'unassigned') {
        items = items.filter(t => !t.assignee_id);
      }
      setTasks(items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTeamMembers();
  }, []);

  useEffect(() => {
    loadTasks(filters);
  }, [filters, loadTasks]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: key as TaskListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSelectAll = () => {
    if (selectedIds.size === tasks.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(tasks.map(t => t.id)));
    }
  };

  const handleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkStatusChange = async (status: Status) => {
    if (selectedIds.size === 0) return;
    setSubmitting(true);
    try {
      await bulk_update_task_status({ task_ids: Array.from(selectedIds), status });
      showToast(`Updated ${selectedIds.size} tasks`, 'success');
      setSelectedIds(new Set());
      loadTasks(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.title.trim()) return;
    setSubmitting(true);
    try {
      const creatorId = teamMembers.length > 0 ? teamMembers[0].id : '00000000-0000-0000-0000-000000000000';
      await create_task({ ...formData, created_by: creatorId });
      showToast('Task created successfully', 'success');
      setShowCreateModal(false);
      setFormData({ title: '', description: '', status: 'TO_DO', priority: 'MEDIUM', assignee_id: null, created_by: '' });
      loadTasks(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingTask) return;
    setSubmitting(true);
    try {
      await update_task(editingTask.id, updateFormData);
      showToast('Task updated successfully', 'success');
      setEditingTask(null);
      loadTasks(filters);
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
      loadTasks(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleInlineStatusChange = async (task: TaskResponse, status: Status) => {
    try {
      await update_task(task.id, { status });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status } : t));
      setStatusDropdown(null);
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setUpdateFormData({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee_id
    });
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const getStatusPillClass = (status: Status) => {
    switch (status) {
      case 'TO_DO': return 'pill-todo';
      case 'IN_PROGRESS': return 'pill-in-progress';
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

  const columns: Column<TaskResponse>[] = [
    {
      key: 'checkbox',
      header: '',
      width: '48px',
      render: (_, row) => (
        <input
          type="checkbox"
          className="checkbox"
          checked={selectedIds.has(row.id)}
          onChange={() => handleSelect(row.id)}
        />
      )
    },
    { key: 'title', header: 'Title', sortable: true },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (_, row) => (
        <div className="inline-dropdown">
          <span
            className={`pill pill-clickable ${getStatusPillClass(row.status)}`}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="inline-dropdown-menu">
              {STATUS_OPTIONS.map(s => (
                <div key={s} className="inline-dropdown-item" onClick={(e) => { e.stopPropagation(); handleInlineStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: (_, row) => <span className={`pill ${getPriorityPillClass(row.priority)}`}>{row.priority}</span>
    },
    {
      key: 'assignee_id',
      header: 'Assignee',
      render: (_, row) => row.assignee ? (
        <div className="assignee-cell">
          <div className="avatar">{row.assignee.name.charAt(0).toUpperCase()}</div>
          <span className="assignee-name">{row.assignee.name}</span>
        </div>
      ) : <span className="unassigned">Unassigned</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      sortable: true,
      render: (_, row) => formatDate(row.created_at)
    },
    {
      key: 'actions',
      header: '',
      width: '100px',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
          </button>
          <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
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
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          New Task
        </button>
      </div>
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search tasks..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as Status || undefined, page: 1 }))}
        >
          <option value="">All Status</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value as Priority || undefined, page: 1 }))}
        >
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.assignee_id || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, assignee_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Assignees</option>
          <option value="unassigned">Unassigned</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {selectedIds.size > 0 && (
        <div className="bulk-actions">
          <span className="bulk-actions-text">{selectedIds.size} selected</span>
          <select
            className="filter-select"
            value=""
            onChange={(e) => e.target.value && handleBulkStatusChange(e.target.value as Status)}
            disabled={submitting}
          >
            <option value="">Change status to...</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <button className="btn btn-secondary btn-sm" onClick={() => setSelectedIds(new Set())}>Clear</button>
        </div>
      )}
      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 48 }}>
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={tasks.length > 0 && selectedIds.size === tasks.length}
                    onChange={handleSelectAll}
                  />
                </th>
                {columns.slice(1).map(col => (
                  <th
                    key={String(col.key)}
                    style={{ width: col.width }}
                    className={col.sortable ? 'sortable' : ''}
                    onClick={() => col.sortable && handleSort(String(col.key))}
                  >
                    {col.header}
                    {col.sortable && filters.sort_by === String(col.key) && (
                      <span style={{ marginLeft: 4 }}>{filters.order === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3, 4, 5].map(i => (
                  <tr key={i}>
                    {columns.map((_, j) => (
                      <td key={j}><div className="skeleton" style={{ height: 20, width: j === 1 ? '80%' : '60%' }} /></td>
                    ))}
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={columns.length}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
                        </svg>
                      </div>
                      <h3 className="empty-state-title">No tasks found</h3>
                      <p className="empty-state-text">Create your first task to get started</p>
                      <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Create Task</button>
                    </div>
                  </td>
                </tr>
              ) : (
                tasks.map(task => (
                  <tr key={task.id} className="clickable" onClick={() => navigate(`/tasks/${task.id}`)}>
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="checkbox"
                        checked={selectedIds.has(task.id)}
                        onChange={() => handleSelect(task.id)}
                      />
                    </td>
                    <td>{task.title}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="inline-dropdown">
                        <span
                          className={`pill pill-clickable ${getStatusPillClass(task.status)}`}
                          onClick={() => setStatusDropdown(statusDropdown === task.id ? null : task.id)}
                        >
                          {task.status.replace('_', ' ')}
                        </span>
                        {statusDropdown === task.id && (
                          <div className="inline-dropdown-menu">
                            {STATUS_OPTIONS.map(s => (
                              <div key={s} className="inline-dropdown-item" onClick={() => handleInlineStatusChange(task, s)}>
                                {s.replace('_', ' ')}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td><span className={`pill ${getPriorityPillClass(task.priority)}`}>{task.priority}</span></td>
                    <td>
                      {task.assignee ? (
                        <div className="assignee-cell">
                          <div className="avatar">{task.assignee.name.charAt(0).toUpperCase()}</div>
                          <span className="assignee-name">{task.assignee.name}</span>
                        </div>
                      ) : <span className="unassigned">Unassigned</span>}
                    </td>
                    <td>{formatDate(task.created_at)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="actions-cell">
                        <button className="action-btn" onClick={() => openEditModal(task)} title="Edit">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                        </button>
                        <button className="action-btn danger" onClick={() => handleDelete(task.id)} title="Delete">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">
              Showing {(page - 1) * (filters.page_size || 20) + 1} - {Math.min(page * (filters.page_size || 20), total)} of {total}
            </span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(prev => ({ ...prev, page: page - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = page <= 3 ? i + 1 : page + i - 2;
                if (p < 1 || p > totalPages) return null;
                return (
                  <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters(prev => ({ ...prev, page: p }))}>{p}</button>
                );
              })}
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(prev => ({ ...prev, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Task</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} placeholder="Enter task title" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" value={formData.description || ''} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value || null }))} placeholder="Enter task description" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input form-select" value={formData.status} onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input form-select" value={formData.priority} onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input form-select" value={formData.assignee_id || ''} onChange={(e) => setFormData(prev => ({ ...prev, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !formData.title.trim()}>
                {submitting ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingTask && (
        <div className="modal-overlay" onClick={() => setEditingTask(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setEditingTask(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={updateFormData.title || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" value={updateFormData.description || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input form-select" value={updateFormData.status || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input form-select" value={updateFormData.priority || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input form-select" value={updateFormData.assignee_id || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingTask(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};

export default TasksPage;