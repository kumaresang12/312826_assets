import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tasks, list_components, create_task, update_task, delete_task } from '../api-client';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, Priority, Component } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const getStatusPillClass = (status: TaskStatus) => {
  const map: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', completed: 'pill-green' };
  return map[status];
};

const getPriorityPillClass = (p: Priority) => {
  const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p];
};

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Task | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const [filters, setFilters] = useState<TaskListParams>({
    search: '',
    status: undefined,
    priority: undefined,
    assignee: '',
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });

  const [form, setForm] = useState<TaskCreate>({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    component_id: null,
    assignee: '',
    due_date: '',
    estimated_hours: null,
  });

  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [taskRes, compRes] = await Promise.all([
        list_tasks(params),
        list_components({ page_size: 100 }),
      ]);
      setTasks(taskRes.items);
      setTotal(taskRes.total);
      setTotalPages(taskRes.total_pages);
      setComponents(compRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const handleSort = (key: string) => {
    setFilters((f) => ({
      ...f,
      sort_by: key as TaskListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters((f) => ({ ...f, page }));
  };

  const clearFilters = () => {
    setFilters({ sort_by: 'created_at', order: 'desc', page: 1, page_size: 20 });
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      title: '',
      description: '',
      status: 'todo',
      priority: 'medium',
      component_id: null,
      assignee: '',
      due_date: '',
      estimated_hours: null,
    });
    setModalOpen(true);
  };

  const openEditModal = (item: Task) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || '',
      status: item.status,
      priority: item.priority,
      component_id: item.component_id,
      assignee: item.assignee || '',
      due_date: item.due_date || '',
      estimated_hours: item.estimated_hours,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const submitData = {
        ...form,
        component_id: form.component_id || null,
        assignee: form.assignee || null,
        due_date: form.due_date || null,
        estimated_hours: form.estimated_hours || null,
      };
      if (editItem) {
        const updateData: TaskUpdate = { ...submitData, actual_hours: editItem.actual_hours };
        await update_task(editItem.id, updateData);
        setToast('Task updated');
      } else {
        await create_task(submitData);
        setToast('Task created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    try {
      await update_task(task.id, { status: newStatus });
      setToast('Status updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
    setStatusDropdown(null);
    setTimeout(() => setToast(null), 3000);
  };

  const columns: Column<Task>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusPillClass(v as TaskStatus)}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {TASK_STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityPillClass(v as Priority)}`}>{String(v)}</span> },
    { key: 'component_name', header: 'Component', render: (v, row) => v ? (
      <span style={{ color: 'var(--color-primary)', cursor: 'pointer' }} onClick={() => row.component_id && navigate(`/components/${row.component_id}`)}>{String(v)}</span>
    ) : '-' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {v || '-'}
        {row.is_overdue && <span className="overdue-badge">⚠ Overdue</span>}
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input type="text" className="filter-input" placeholder="Search by title..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <input type="text" className="filter-input" placeholder="Filter by assignee..." value={filters.assignee || ''} onChange={(e) => handleFilterChange('assignee', e.target.value)} />
          <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear Filters</button>
        </div>
        {loading ? (
          <div className="loading">Loading tasks...</div>
        ) : error ? (
          <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No tasks found</p>
            <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
          </div>
        ) : (
          <>
            <DataTable
              data={tasks}
              columns={columns}
              sortBy={filters.sort_by}
              order={filters.order}
              onSort={handleSort}
              actions={(row) => (
                <>
                  <button className="btn btn-icon btn-sm" title="View" onClick={() => navigate(`/tasks/${row.id}`)}>👁</button>
                  <button className="btn btn-icon btn-sm" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
                  <button className="btn btn-icon btn-sm" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <div className="pagination-info">Showing {tasks.length} of {total} tasks</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => handlePageChange((filters.page || 1) - 1)}>Previous</button>
                <span style={{ padding: '0 1rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => handlePageChange((filters.page || 1) + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                      {TASK_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || null })}>
                  <option value="">No component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input type="text" className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}