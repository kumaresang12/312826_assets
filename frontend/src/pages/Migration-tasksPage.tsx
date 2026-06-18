import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import type { MigrationTask, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types';

export default function MigrationTasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<MigrationTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationTaskListParams>(() => {
    const initial: MigrationTaskListParams = {};
    const statusParam = searchParams.get('status');
    if (statusParam && (TASK_STATUS_OPTIONS as readonly string[]).includes(statusParam)) {
      initial.status = statusParam as MigrationTaskListParams['status'];
    }
    return initial;
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTask | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({ name: '', component_type: 'component', priority: 'medium', estimated_hours: 1 });
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [inlineEdit, setInlineEdit] = useState<string | null>(null);

  const loadData = async (params: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(params);
      setItems(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', component_type: 'component', priority: 'medium', estimated_hours: 1, status: 'pending' });
    setModalOpen(true);
  };

  const openEdit = (item: MigrationTask) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, component_type: item.component_type, source_path: item.source_path, target_path: item.target_path, status: item.status, priority: item.priority, estimated_hours: item.estimated_hours, due_date: item.due_date, notes: item.notes });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: MigrationTaskUpdate = { name: form.name, description: form.description, component_type: form.component_type, source_path: form.source_path, target_path: form.target_path, status: form.status, priority: form.priority, estimated_hours: form.estimated_hours, due_date: form.due_date, notes: form.notes };
        const updated = await update_migration_task(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Task updated');
      } else {
        const created = await create_migration_task(form);
        setItems([created, ...items]);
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
      setItems(items.filter(i => i.id !== id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleInlineStatusChange = async (id: string, newStatus: MigrationTaskUpdate['status']) => {
    setInlineEdit(id);
    try {
      const updated = await update_migration_task(id, { status: newStatus });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setInlineEdit(null);
    }
  };

  const statusPill = (s: string, taskId: string) => {
    if (inlineEdit === taskId) return <span className="pill pill-gray">Saving...</span>;
    return (
      <select className="inline-select" value={s} onChange={e => handleInlineStatusChange(taskId, e.target.value as MigrationTaskUpdate['status'])} style={{ background: 'transparent', border: 'none', padding: 0 }}>
        {TASK_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt.replace('_', ' ')}</option>)}
      </select>
    );
  };

  const priorityPill = (p: string) => {
    const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-info', high: 'pill-amber', critical: 'pill-error' };
    return <span className={`pill ${map[p] || 'pill-gray'}`}>{p}</span>;
  };

  const columns: Column<MigrationTask>[] = [
    { key: 'task_number', header: 'ID', render: v => <code>{String(v)}</code> },
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => statusPill(String(v), row.id) },
    { key: 'priority', header: 'Priority', render: v => priorityPill(String(v)) },
    { key: 'estimated_hours', header: 'Est. Hours', render: v => `${v}h` },
    { key: 'due_date', header: 'Due Date', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={() => navigate(`/migration-tasks/${row.id}`)} title="View">👁️</button>
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search tasks..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as MigrationTaskListParams['status'] || undefined }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as MigrationTaskListParams['priority'] || undefined }))}>
          <option value="">All Priority</option>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.component_type || ''} onChange={e => setFilters(f => ({ ...f, component_type: e.target.value as MigrationTaskListParams['component_type'] || undefined }))}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} emptyMessage="No migration tasks found. Create your first task!" />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Create Task'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Type</label>
                <select className="form-select" value={form.component_type} onChange={e => setForm({ ...form, component_type: e.target.value as MigrationTaskCreate['component_type'] })}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Path</label>
                <input className="form-input" value={form.source_path || ''} onChange={e => setForm({ ...form, source_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Path</label>
                <input className="form-input" value={form.target_path || ''} onChange={e => setForm({ ...form, target_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm({ ...form, status: e.target.value as MigrationTaskCreate['status'] })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as MigrationTaskCreate['priority'] })}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours} onChange={e => setForm({ ...form, estimated_hours: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}