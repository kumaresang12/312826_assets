import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_components } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, ComponentResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

const statusColors: Record<TaskStatus, string> = {
  todo: 'pill-gray',
  in_progress: 'pill-blue',
  review: 'pill-yellow',
  done: 'pill-green',
};

const priorityColors: Record<TaskPriority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red',
};

export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: '',
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: undefined,
    component_id: undefined,
    assignee: '',
  });
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({
    title: '',
    description: '',
    component_id: '',
    status: 'todo',
    priority: 'medium',
    assignee: '',
    estimated_hours: undefined,
    due_date: '',
    tags: [],
  });
  const [tagsInput, setTagsInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TaskListParams = filters) => {
    setLoading(true);
    try {
      const res = await list_tasks({ ...params, page: pagination.page, page_size: pagination.page_size });
      setTasks(res.items);
      setPagination({ page: res.page, page_size: res.page_size, total: res.total, total_pages: res.total_pages });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadComponents();
  }, []);

  useEffect(() => {
    loadData();
  }, [filters, pagination.page]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPagination((p) => ({ ...p, page: 1 }));
    }, 300);
    setDebounce(timer);
  };

  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', description: '', component_id: components[0]?.id || '', status: 'todo', priority: 'medium', assignee: '', estimated_hours: undefined, due_date: '', tags: [] });
    setTagsInput('');
    setModalOpen(true);
  };

  const openEdit = (item: TaskResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || '',
      component_id: item.component_id,
      status: item.status,
      priority: item.priority,
      assignee: item.assignee || '',
      estimated_hours: item.estimated_hours || undefined,
      due_date: item.due_date || '',
      tags: item.tags || [],
    });
    setTagsInput((item.tags || []).join(', '));
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const tags = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
    try {
      if (editItem) {
        const updateData: TaskUpdate = { ...form, tags };
        await update_task(editItem.id, updateData);
        setToast('Task updated');
      } else {
        await create_task({ ...form, tags });
        setToast('Task created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    {
      key: 'component_name',
      header: 'Component',
      render: (v, row) => <span className="link" onClick={(e) => { e.stopPropagation(); navigate(`/components/${row.component_id}`); }}>{v}</span>,
    },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as TaskStatus]}`}>{v}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityColors[v as TaskPriority]}`}>{v}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (v, row) => (
        <span>
          {v ? new Date(v as string).toLocaleDateString() : '-'}
          {row.is_overdue && <span className="badge badge-overdue" style={{ marginLeft: '0.5rem' }}>OVERDUE</span>}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => navigate(`/tasks/${row.id}`)}>👁️</button>
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={() => loadData()}>🔄</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search title..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={(e) => handleFilterChange('component_id', e.target.value)}>
            <option value="">All</option>
            {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
            <option value="">All</option>
            {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <input className="filter-input" placeholder="Assignee..." value={filters.assignee || ''} onChange={(e) => handleFilterChange('assignee', e.target.value)} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">Error: {error}</div> : <DataTable data={tasks} columns={columns} keyField="id" />}
        {!loading && !error && (
          <div className="pagination">
            <div className="pagination-info">Showing {tasks.length} of {pagination.total}</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={pagination.page === 1} onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={pagination.page >= pagination.total_pages} onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Component <span className="required">*</span></label>
                <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })}>
                  <option value="">Select component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tags (comma-separated)</label>
                <input className="form-input" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} />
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