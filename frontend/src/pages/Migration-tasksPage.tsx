import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task, list_components, list_developers } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, ComponentResponse, DeveloperResponse } from '../types';
import { TASK_STATUS_OPTIONS, PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusColors: Record<string, string> = {
  todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', done: 'pill-green', blocked: 'pill-red'
};

export default function MigrationTasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [developers, setDevelopers] = useState<DeveloperResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationTaskResponse | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationTaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as MigrationTaskListParams['status']) || undefined,
    phase: (searchParams.get('phase') as MigrationTaskListParams['phase']) || undefined,
    component_id: searchParams.get('component_id') || undefined,
    developer_id: searchParams.get('developer_id') || undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [formData, setFormData] = useState<MigrationTaskCreate>({
    title: '', component_id: '', phase: 'foundation'
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list_migration_tasks({ ...filters, page });
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch { /* ignore */ }
  };

  const loadDevelopers = async () => {
    try {
      const res = await list_developers({ page_size: 100, is_active: true });
      setDevelopers(res.items);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadTasks(); }, [loadTasks]);
  useEffect(() => { loadComponents(); loadDevelopers(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFilterChange = (key: keyof MigrationTaskListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    setPage(1);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v) params.set(k, String(v)); });
    setSearchParams(params);
  };

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => handleFilterChange('search', value), 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: string) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    setFilters({ ...filters, sort_by: key as MigrationTaskListParams['sort_by'], order: newOrder });
  };

  const openCreateModal = () => {
    setEditItem(null);
    setFormData({ title: '', component_id: components[0]?.id || '', phase: 'foundation' });
    setModalOpen(true);
  };

  const openEditModal = (item: MigrationTaskResponse) => {
    setEditItem(item);
    setFormData({
      title: item.title,
      description: item.description || '',
      component_id: item.component_id,
      developer_id: item.developer_id,
      phase: item.phase,
      due_date: item.due_date
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updateData: MigrationTaskUpdate = { ...formData };
        await update_migration_task(editItem.id, updateData);
        setToast('Task updated');
      } else {
        await create_migration_task(formData);
        setToast('Task created');
      }
      setModalOpen(false);
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_migration_task(id);
      setToast('Task deleted');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: MigrationTaskUpdate['status']) => {
    try {
      await update_migration_task(id, { status });
      setStatusDropdown(null);
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'title', header: 'Title', sortable: true },
    { key: 'component_name', header: 'Component' },
    { key: 'phase', header: 'Phase', render: v => <span className="pill pill-gray">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', sortable: true, render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${statusColors[v as string]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'developer_name', header: 'Assignee', render: v => v || '-' },
    { key: 'due_date', header: 'Due Date', sortable: true, render: (v, row) => (
      <span>
        {v || '-'}
        {row.is_overdue && <span className="overdue-badge">OVERDUE</span>}
      </span>
    )},
    { key: 'is_overdue', header: '', render: () => null }
  ];

  const filteredColumns = columns.filter(c => c.key !== 'is_overdue');

  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search tasks..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={e => handleFilterChange('phase', e.target.value)}>
          <option value="">All Phases</option>
          {PHASE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_id || ''} onChange={e => handleFilterChange('component_id', e.target.value)}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.developer_id || ''} onChange={e => handleFilterChange('developer_id', e.target.value)}>
          <option value="">All Developers</option>
          {developers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : (
        <>
          <DataTable
            data={tasks}
            columns={filteredColumns}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            renderActions={row => (
              <>
                <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <div className="pagination-info">Showing {tasks.length} of {total} tasks</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Add Task'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input type="text" className="form-input" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Component</label>
                  <select className="form-select" value={formData.component_id} onChange={e => setFormData({ ...formData, component_id: e.target.value })} required>
                    <option value="">Select component...</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select className="form-select" value={formData.phase} onChange={e => setFormData({ ...formData, phase: e.target.value as MigrationTaskCreate['phase'] })} required>
                    {PHASE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={formData.developer_id || ''} onChange={e => setFormData({ ...formData, developer_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {developers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={formData.due_date || ''} onChange={e => setFormData({ ...formData, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}