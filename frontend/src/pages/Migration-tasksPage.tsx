import { useState, useEffect } from 'react';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_components, list_team_members } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, ComponentResponse, TeamMemberResponse, TaskStatus, TaskPriority } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function MigrationTasksPage() {
  const [items, setItems] = useState<MigrationTaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [filters, setFilters] = useState<MigrationTaskListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTaskResponse | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({ title: '', component_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [priorityDropdown, setPriorityDropdown] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [comps, members] = await Promise.all([
          list_components({ page_size: 100 }),
          list_team_members({ page_size: 100 })
        ]);
        setComponents(comps.items);
        setTeamMembers(members.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);

  const loadData = async (p: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(p);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', component_id: components[0]?.id || '', status: 'pending', priority: 'medium' });
    setModalOpen(true);
  };

  const openEdit = (item: MigrationTaskResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      component_id: item.component_id,
      assignee_id: item.assignee_id,
      status: item.status,
      priority: item.priority,
      due_date: item.due_date,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        await update_migration_task(editItem.id, form as MigrationTaskUpdate);
        setToast('Task updated');
      } else {
        await create_migration_task(form);
        setToast('Task created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(id);
      setToast('Task deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: MigrationTaskResponse, newStatus: TaskStatus) => {
    try {
      await update_migration_task(item.id, { status: newStatus });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handlePriorityChange = async (item: MigrationTaskResponse, newPriority: TaskPriority) => {
    try {
      await update_migration_task(item.id, { priority: newPriority });
      setPriorityDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPillClass = (status: TaskStatus) => {
    const map: Record<TaskStatus, string> = {
      pending: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red'
    };
    return map[status];
  };

  const getPriorityPillClass = (priority: TaskPriority) => {
    const map: Record<TaskPriority, string> = {
      low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red'
    };
    return map[priority];
  };

  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component' },
    { key: 'assignee_name', header: 'Assignee', render: v => v || '-' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusPillClass(v as TaskStatus)}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getPriorityPillClass(v as TaskPriority)}`} onClick={() => setPriorityDropdown(priorityDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
          {String(v)}
        </span>
        {priorityDropdown === row.id && (
          <div className="status-dropdown-menu">
            {TASK_PRIORITY_OPTIONS.map(p => (
              <div key={p} className="status-dropdown-item" onClick={() => handlePriorityChange(row, p)}>{p}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span className={row.is_overdue ? 'overdue' : ''}>
        {v ? new Date(String(v)).toLocaleDateString() : '-'}
        {row.is_overdue && <span className="overdue-icon">⚠️</span>}
      </span>
    )},
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="pill pill-red">Yes</span> : <span className="pill pill-gray">No</span> }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as TaskPriority || undefined, page: 1 }))}>
            <option value="">All</option>
            {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select className="filter-select" value={filters.assignee_id || ''} onChange={e => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <div className="actions">
                <button className="btn btn-sm btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </div>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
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
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  <option value="">Select...</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min={0} value={form.estimated_hours ?? ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" min={0} value={form.actual_hours ?? ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} />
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