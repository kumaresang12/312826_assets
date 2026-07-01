import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_migration_tasks, get_migration_task, create_migration_task, update_migration_task, delete_migration_task, list_components } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, ComponentResponse } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  switch (s) {
    case 'todo': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'review': return 'pill-yellow';
    case 'done': return 'pill-green';
    default: return 'pill-gray';
  }
};
const priorityPillClass = (p: string) => {
  switch (p) {
    case 'low': return 'pill-gray';
    case 'medium': return 'pill-blue';
    case 'high': return 'pill-orange';
    case 'critical': return 'pill-red';
    default: return 'pill-gray';
  }
};
export default function MigrationTasksPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [items, setItems] = useState<MigrationTaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [filters, setFilters] = useState<MigrationTaskListParams>({ search: '', page: 1, page_size: 20 });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTaskResponse | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({
    title: '',
    description: '',
    component_id: '',
    status: 'todo',
    priority: 'medium',
    assignee: '',
    due_date: '',
    estimated_hours: undefined,
  });
  const [saving, setSaving] = useState(false);
  const [detailItem, setDetailItem] = useState<MigrationTaskResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(params);
      setItems(res.items);
      setTotal(res.total);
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
    } catch (_) {}
  };
  useEffect(() => {
    loadData(filters);
    loadComponents();
  }, [filters.status, filters.priority, filters.component_id, filters.page]);
  useEffect(() => {
    if (id) {
      setDetailLoading(true);
      get_migration_task(id)
        .then(setDetailItem)
        .catch(e => setToast((e as Error).message))
        .finally(() => setDetailLoading(false));
    } else {
      setDetailItem(null);
    }
  }, [id]);
  const handleSearchChange = (val: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: val, page: 1 }));
      loadData({ ...filters, search: val, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', description: '', component_id: components[0]?.id || '', status: 'todo', priority: 'medium', assignee: '', due_date: '', estimated_hours: undefined });
    setModalOpen(true);
  };
  const openEdit = (item: MigrationTaskResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || '',
      component_id: item.component_id,
      status: item.status,
      priority: item.priority,
      assignee: item.assignee || '',
      due_date: item.due_date || '',
      estimated_hours: item.estimated_hours ?? undefined,
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, estimated_hours: form.estimated_hours || null, due_date: form.due_date || null, assignee: form.assignee || null, description: form.description || null };
      if (editItem) {
        const updated = await update_migration_task(editItem.id, payload as MigrationTaskUpdate);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        if (detailItem?.id === updated.id) setDetailItem(updated);
        setToast('Task updated');
      } else {
        const created = await create_migration_task(payload);
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast('Task created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: MigrationTaskResponse) => {
    if (!window.confirm(`Delete task "${item.title}"?`)) return;
    try {
      await delete_migration_task(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: MigrationTaskResponse, newStatus: MigrationTaskResponse['status']) => {
    try {
      const updated = await update_migration_task(item.id, { status: newStatus });
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => setModalOpen(false)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h3>
          <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label required">Title</label>
            <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label required">Component</label>
            <select className="form-select" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}>
              <option value="">Select component</option>
              {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as MigrationTaskCreate['status'] })}>
              {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as MigrationTaskCreate['priority'] })}>
              {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Assignee</label>
            <input className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Estimated Hours</label>
            <input className="form-input" type="number" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.title || !form.component_id}>
            {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
  if (id && detailItem) {
    return (
      <div>
        <a href="#" className="back-link" onClick={(e) => { e.preventDefault(); navigate('/tasks'); }}>← Back to Tasks</a>
        <div className="page-header">
          <h2 className="page-title">{detailItem.task_number}: {detailItem.title}</h2>
          <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{detailItem.component_name}</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(detailItem.status)}`}>{detailItem.status}</span></div></div>
              <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${priorityPillClass(detailItem.priority)}`}>{detailItem.priority}</span></div></div>
              <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{detailItem.assignee || '—'}</div></div>
              <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{detailItem.due_date || '—'} {detailItem.is_overdue && <span className="badge badge-red">Overdue</span>}</div></div>
              <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{detailItem.estimated_hours ?? '—'}</div></div>
              <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{detailItem.description || '—'}</div></div>
              <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailItem.created_at).toLocaleString()}</div></div>
              <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(detailItem.updated_at).toLocaleString()}</div></div>
            </div>
          </div>
        </div>
        {modalOpen && renderModal()}
        {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      </div>
    );
  }
  if (id && detailLoading) {
    return <div className="loading"><div className="spinner"></div>Loading task...</div>;
  }
  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${statusPillClass(String(v))}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{String(v)}</span>
        {statusDropdown === row.id && (
          <div className="dropdown-menu">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'assignee', header: 'Assignee', render: v => v || '—' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span>{v || '—'} {row.is_overdue && <span className="badge badge-red">Overdue</span>}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="View" onClick={() => navigate(`/tasks/${row.id}`)}>👁</button>
        <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Migration Tasks ({total})</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search tasks..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as MigrationTaskListParams['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as MigrationTaskListParams['priority'] || undefined, page: 1 })}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters({ ...filters, component_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading"><div className="spinner"></div>Loading...</div>
          ) : error ? (
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          ) : (
            <DataTable<MigrationTaskResponse> data={items} columns={columns} keyField="id" />
          )}
        </div>
      </div>
      {!loading && total > (filters.page_size || 20) && (
        <div className="pagination">
          <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {modalOpen && renderModal()}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}