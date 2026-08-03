import { useState, useEffect } from 'react';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_team_members, list_components } from '../api-client';
import type { MigrationTask, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, TeamMember, Component, TaskStatus } from '../types';
import { TASK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function MigrationTasksPage() {
  const [tasks, setTasks] = useState<MigrationTask[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationTaskListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTask | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({
    title: '', description: '', status: 'backlog', component_id: null, assigned_to_id: null, estimated_hours: null, due_date: null
  });
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: MigrationTaskListParams) => {
    try {
      setLoading(true);
      const [taskRes, teamRes, compRes] = await Promise.all([
        list_migration_tasks({ ...params, page, page_size: 20 }),
        list_team_members({ page_size: 100 }),
        list_components({ page_size: 100 })
      ]);
      setTasks(taskRes.items);
      setTotalPages(taskRes.total_pages);
      setTeamMembers(teamRes.items);
      setComponents(compRes.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  };

  const handleCreate = async () => {
    try {
      await create_migration_task(form);
      setShowModal(false);
      setToast('Task created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: MigrationTaskUpdate = { ...form };
      await update_migration_task(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Task updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(id);
      setToast('Task deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleStatusChange = async (task: MigrationTask, newStatus: TaskStatus) => {
    try {
      await update_migration_task(task.id, { status: newStatus });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', description: '', status: 'backlog', component_id: null, assigned_to_id: null, estimated_hours: null, due_date: null });
    setShowModal(true);
  };

  const openEdit = (task: MigrationTask) => {
    setEditItem(task);
    setForm({
      title: task.title, description: task.description || '', status: task.status,
      component_id: task.component_id, assigned_to_id: task.assigned_to_id,
      estimated_hours: task.estimated_hours, due_date: task.due_date
    });
    setShowModal(true);
  };

  const statusColors: Record<string, string> = { backlog: 'pill-gray', todo: 'pill-blue', in_progress: 'pill-yellow', review: 'pill-purple', done: 'pill-green' };

  const columns: Column<MigrationTask>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${statusColors[v as string]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }} style={{ cursor: 'pointer' }}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-content">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-option" onClick={e => { e.stopPropagation(); handleStatusChange(row, s); }}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'assigned_to_name', header: 'Assignee', render: v => v || '-' },
    { key: 'due_date', header: 'Due Date', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="overdue">Yes</span> : '-' }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by title..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined })); setPage(1); }}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, component_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<MigrationTask>
            data={tasks}
            columns={columns}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm(f => ({ ...f, component_id: e.target.value || null }))}>
                  <option value="">None</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assigned_to_id || ''} onChange={e => setForm(f => ({ ...f, assigned_to_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min={0} value={form.estimated_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}