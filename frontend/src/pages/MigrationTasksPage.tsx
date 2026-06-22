import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_migration_tasks, list_services, create_migration_task, update_migration_task, delete_migration_task, execute_migration_task, cancel_migration_task } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, ServiceResponse, TaskStatus, TaskType } from '../types';
import { TASK_STATUS_OPTIONS, TASK_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MigrationTasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MigrationTaskListParams>({});
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTaskResponse | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({ service_id: '', name: '', task_type: 'api_migration' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [executing, setExecuting] = useState<string | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const loadServices = async () => { try { const res = await list_services({ page_size: 100 }); setServices(res.items); } catch {} };
    loadServices();
  }, []);
  const loadData = async (params: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(params);
      setTasks(res.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ service_id: services[0]?.id || '', name: '', task_type: 'api_migration' });
    setShowModal(true);
  };
  const openEdit = (item: MigrationTaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ service_id: item.service_id, name: item.name, task_type: item.task_type, description: item.description, priority: item.priority, configuration: item.configuration });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: MigrationTaskUpdate = { name: form.name, description: form.description, priority: form.priority, configuration: form.configuration };
        const updated = await update_migration_task(editItem.id, upd);
        setTasks(t => t.map(x => x.id === updated.id ? updated : x));
        showToast('Task updated');
      } else {
        const created = await create_migration_task(form);
        setTasks(t => [...t, created]);
        showToast('Task created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (item: MigrationTaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (['running', 'completed', 'failed'].includes(item.status)) { showToast('Cannot delete task in this status', 'error'); return; }
    if (!window.confirm(`Delete task "${item.name}"?`)) return;
    try {
      await delete_migration_task(item.id);
      setTasks(t => t.filter(x => x.id !== item.id));
      showToast('Task deleted');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleExecute = async (item: MigrationTaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Execute task "${item.name}"?`)) return;
    setExecuting(item.id);
    try {
      const updated = await execute_migration_task(item.id);
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
      showToast('Task execution started');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setExecuting(null); }
  };
  const handleCancel = async (item: MigrationTaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Cancel task "${item.name}"?`)) return;
    setExecuting(item.id);
    try {
      const updated = await cancel_migration_task(item.id);
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
      showToast('Task cancelled');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setExecuting(null); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'name', header: 'Name' },
    { key: 'service_name', header: 'Service' },
    { key: 'task_type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`priority-badge priority-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        {row.status === 'queued' && <button className="btn btn-success btn-sm" onClick={e => handleExecute(row, e)} disabled={executing === row.id}>{executing === row.id ? '...' : 'Execute'}</button>}
        {(row.status === 'queued' || row.status === 'running') && <button className="btn btn-secondary btn-sm" onClick={e => handleCancel(row, e)} disabled={executing === row.id}>Cancel</button>}
        <button className="icon-btn" onClick={e => openEdit(row, e)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => handleDelete(row, e)} title="Delete" disabled={['running', 'completed', 'failed'].includes(row.status)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search tasks..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.service_id || ''} onChange={e => setFilters(f => ({ ...f, service_id: e.target.value || undefined }))}>
          <option value="">All Services</option>
          {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.task_type || ''} onChange={e => setFilters(f => ({ ...f, task_type: e.target.value as TaskType || undefined }))}>
          <option value="">All Types</option>
          {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <button className="refresh-btn" onClick={() => loadData(filters)} title="Refresh">🔄</button>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} onRowClick={row => navigate(`/tasks/${row.id}`)} emptyMessage="No tasks found" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Service</label><select className="form-select" value={form.service_id} onChange={e => setForm(f => ({ ...f, service_id: e.target.value }))} disabled={!!editItem}>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={form.task_type} onChange={e => setForm(f => ({ ...f, task_type: e.target.value as TaskType }))} disabled={!!editItem}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority (1-5)</label><select className="form-select" value={form.priority ?? 3} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))}>{[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Configuration (JSON)</label><textarea className="form-textarea" value={JSON.stringify(form.configuration || {}, null, 2)} onChange={e => { try { setForm(f => ({ ...f, configuration: JSON.parse(e.target.value) })); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.service_id}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}