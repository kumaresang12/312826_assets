import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_team_members, list_components } from '../api-client';
import type { MigrationTask, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, TeamMember, Component, TaskStatus, Priority } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function MigrationTasksPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<MigrationTask[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTask | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationTaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    assigned_to: searchParams.get('assigned_to') || undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<MigrationTaskCreate>({
    title: '', description: null, component_id: null, assigned_to: null,
    status: 'todo', priority: 'medium', estimated_hours: null, actual_hours: null, due_date: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadRelated = async () => {
    try {
      const [t, c] = await Promise.all([
        list_team_members({ page_size: 100 }),
        list_components({ page_size: 100 })
      ]);
      setTeamMembers(t.items);
      setComponents(c.items);
    } catch (_) {}
  };

  useEffect(() => { loadRelated(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleFilter = (key: keyof MigrationTaskListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as MigrationTaskListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({
      title: '', description: null, component_id: null, assigned_to: null,
      status: 'todo', priority: 'medium', estimated_hours: null, actual_hours: null, due_date: null
    });
    setModalOpen(true);
  };

  const openEdit = (item: MigrationTask) => {
    setEditItem(item);
    setForm({
      title: item.title, description: item.description, component_id: item.component_id,
      assigned_to: item.assigned_to, status: item.status, priority: item.priority,
      estimated_hours: item.estimated_hours, actual_hours: item.actual_hours, due_date: item.due_date
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_migration_task(editItem.id, form as MigrationTaskUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Task updated', 'success');
      } else {
        const created = await create_migration_task(form);
        setItems([created, ...items]);
        showToast('Task created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (item: MigrationTask, status: TaskStatus) => {
    try {
      const updated = await update_migration_task(item.id, { status });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setStatusDropdown(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const statusColor = (s: TaskStatus) => {
    const map: Record<TaskStatus, string> = { todo: 'gray', in_progress: 'blue', review: 'purple', done: 'green', blocked: 'red' };
    return map[s];
  };
  const priorityColor = (p: Priority) => {
    const map: Record<Priority, string> = { low: 'gray', medium: 'blue', high: 'yellow', critical: 'red' };
    return map[p];
  };

  const getMemberName = (id: string | null) => teamMembers.find(m => m.id === id)?.name || '-';
  const getComponentName = (id: string | null) => components.find(c => c.id === id)?.name || '-';

  const columns: Column<MigrationTask>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill pill-${statusColor(v as TaskStatus)}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{String(v).replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', render: v => <span className={`pill pill-${priorityColor(v as Priority)}`}>{String(v)}</span> },
    { key: 'component_id', header: 'Component', render: v => getComponentName(v as string | null) },
    { key: 'assigned_to', header: 'Assigned', render: v => getMemberName(v as string | null) },
    { key: 'due_date', header: 'Due Date', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="overdue-badge">Overdue</span> : null }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilter('status', e.target.value)}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={e => handleFilter('priority', e.target.value)}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <select className="filter-select" value={filters.assigned_to || ''} onChange={e => handleFilter('assigned_to', e.target.value)}>
            <option value="">All</option>
            {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            renderActions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Prev</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, page - 2) + i;
                if (p > totalPages) return null;
                return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
              })}
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </div>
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
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}