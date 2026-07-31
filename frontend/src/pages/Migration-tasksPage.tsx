import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_team_members, list_components } from '../api-client';
import type { MigrationTask, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, TeamMember, Component, TaskStatus, Priority } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusPillClass = (s: TaskStatus) => {
  switch (s) {
    case 'todo': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'in_review': return 'pill-yellow';
    case 'done': return 'pill-green';
    case 'blocked': return 'pill-red';
  }
};

const priorityPillClass = (p: Priority) => {
  switch (p) {
    case 'low': return 'pill-gray';
    case 'medium': return 'pill-blue';
    case 'high': return 'pill-orange';
    case 'critical': return 'pill-red';
  }
};

export default function MigrationTasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<MigrationTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [filters, setFilters] = useState<MigrationTaskListParams>({
    status: (searchParams.get('status') as TaskStatus) || undefined
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTask | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({
    title: '', status: 'todo', priority: 'medium'
  });

  const loadData = async (params: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(params);
      setItems(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRelated = async () => {
    try {
      const [teamRes, compRes] = await Promise.all([
        list_team_members({ page_size: 100 }),
        list_components({ page_size: 100 })
      ]);
      setTeamMembers(teamRes.items);
      setComponents(compRes.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    loadData(filters);
    loadRelated();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', status: 'todo', priority: 'medium' });
    setModalOpen(true);
  };

  const openEdit = (item: MigrationTask) => {
    setEditItem(item);
    setForm({
      title: item.title, description: item.description, component_id: item.component_id,
      status: item.status, priority: item.priority, assigned_to: item.assigned_to,
      due_date: item.due_date, estimated_hours: item.estimated_hours
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_migration_task(editItem.id, form as MigrationTaskUpdate);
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

  const handleStatusChange = async (item: MigrationTask, status: TaskStatus) => {
    try {
      const updated = await update_migration_task(item.id, { status });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handlePriorityChange = async (item: MigrationTask, priority: Priority) => {
    try {
      const updated = await update_migration_task(item.id, { priority });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<MigrationTask>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    {
      key: 'status', header: 'Status', render: (_, row) => (
        <select
          className={`inline-select pill ${statusPillClass(row.status)}`}
          value={row.status}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as TaskStatus)}
        >
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'priority', header: 'Priority', render: (_, row) => (
        <select
          className={`inline-select pill ${priorityPillClass(row.priority)}`}
          value={row.priority}
          onClick={e => e.stopPropagation()}
          onChange={e => handlePriorityChange(row, e.target.value as Priority)}
        >
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      )
    },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    {
      key: 'due_date', header: 'Due Date', render: (_, row) => (
        <span>
          {row.due_date || '-'}
          {row.is_overdue && <span className="overdue-badge">Overdue</span>}
        </span>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div style={{ display: 'flex', gap: '4px' }} onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined }))}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.assigned_to || ''} onChange={e => setFilters(f => ({ ...f, assigned_to: e.target.value || undefined }))}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={row => navigate(`/tasks/${row.id}`)} />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editItem ? 'Edit Task' : 'Add Task'}</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || null })}>
                  <option value="">None</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="1" max="100" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}