import { useState, useEffect } from 'react';
import { list_migration_tasks, list_components, create_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, ComponentResponse } from '../types';
import { TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS } from '../types';

const taskStatusColors: Record<string, string> = { todo: 'pill-gray', in_progress: 'pill-blue', blocked: 'pill-red', done: 'pill-green' };
const taskTypeColors: Record<string, string> = { conversion: 'pill-purple', testing: 'pill-cyan', documentation: 'pill-teal', review: 'pill-indigo' };

export default function TasksPage() {
  const [items, setItems] = useState<MigrationTaskResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationTaskListParams>({
    search: '',
    component_id: undefined,
    status: undefined,
    task_type: undefined,
    page: 1,
    page_size: 20,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTaskResponse | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({ title: '', component_id: '', task_type: 'conversion', status: 'todo' });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: MigrationTaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_migration_tasks(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadComponents = async () => {
      try {
        const res = await list_components({ page_size: 100 });
        setComponents(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
    }, 300));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', component_id: components[0]?.id || '', task_type: 'conversion', status: 'todo', description: '', estimated_hours: null, actual_hours: null, assignee: '', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (item: MigrationTaskResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      component_id: item.component_id,
      task_type: item.task_type,
      status: item.status,
      description: item.description,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours,
      assignee: item.assignee,
      notes: item.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const { component_id, ...updateData } = form;
        const updated = await update_migration_task(editItem.id, updateData as MigrationTaskUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Task updated');
      } else {
        const created = await create_migration_task(form);
        setItems((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Task created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: MigrationTaskResponse, newStatus: string) => {
    setStatusDropdown(null);
    try {
      const updated = await update_migration_task(item.id, { status: newStatus as MigrationTaskUpdate['status'] });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search by title..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Components</option>
            {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as MigrationTaskListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.task_type || ''} onChange={(e) => setFilters((f) => ({ ...f, task_type: e.target.value as MigrationTaskListParams['task_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {TASK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : items.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <div className="empty-title">No tasks found</div>
            <div className="empty-text">Create your first task to start tracking migration work.</div>
            <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
          </div>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Component</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Est. Hours</th>
                  <th>Actual Hours</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.title}</strong></td>
                    <td>{item.component_name}</td>
                    <td><span className={`badge ${taskTypeColors[item.task_type]}`}>{item.task_type}</span></td>
                    <td>
                      <div className="inline-dropdown">
                        <span className={`pill ${taskStatusColors[item.status]}`} onClick={() => setStatusDropdown(statusDropdown === item.id ? null : item.id)}>
                          {item.status.replace('_', ' ')}
                        </span>
                        {statusDropdown === item.id && (
                          <div className="dropdown-menu">
                            {TASK_STATUS_OPTIONS.map((s) => (
                              <button key={s} className="dropdown-item" onClick={() => handleStatusChange(item, s)}>{s.replace('_', ' ')}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>{item.assignee || '—'}</td>
                    <td>{item.estimated_hours ?? '—'}</td>
                    <td>{item.actual_hours ?? '—'}</td>
                    <td>{new Date(item.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="icon-btn" title="Edit" onClick={() => openEdit(item)}>✏️</button>
                        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(item.id)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <div className="pagination-info">Showing {items.length} of {total} tasks</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input className="form-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Component <span className="required">*</span></label>
                  <select className="form-select" required value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })} disabled={!!editItem}>
                    <option value="">Select component...</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.task_type} onChange={(e) => setForm({ ...form, task_type: e.target.value as MigrationTaskCreate['task_type'] })}>
                      {TASK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MigrationTaskCreate['status'] })}>
                      {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input className="form-input" type="number" step="0.5" min={0.5} value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input className="form-input" type="number" step="0.5" min={0} value={form.actual_hours ?? ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee ?? ''} onChange={(e) => setForm({ ...form, assignee: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}