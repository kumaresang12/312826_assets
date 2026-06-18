import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_developers } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, DeveloperResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, STATE_TYPE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusColors: Record<string, string> = {
  pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-purple', testing: 'pill-yellow', completed: 'pill-green'
};
const priorityColors: Record<string, string> = {
  critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray'
};
const typeColors: Record<string, string> = { functional: 'pill-green', class: 'pill-orange' };
const stateColors: Record<string, string> = { redux: 'pill-purple', context_api: 'pill-teal', local_state: 'pill-gray' };

export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [developers, setDevelopers] = useState<DeveloperResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentListParams['status']) || undefined,
    component_type: (searchParams.get('component_type') as ComponentListParams['component_type']) || undefined,
    state_type: (searchParams.get('state_type') as ComponentListParams['state_type']) || undefined,
    priority: (searchParams.get('priority') as ComponentListParams['priority']) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [formData, setFormData] = useState<ComponentCreate>({
    name: '', component_type: 'functional', state_type: 'local_state', complexity: 5, estimated_hours: 8, priority: 'medium'
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadComponents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list_components({ ...filters, page });
      setComponents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  const loadDevelopers = async () => {
    try {
      const res = await list_developers({ page_size: 100, is_active: true });
      setDevelopers(res.items);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadComponents(); }, [loadComponents]);
  useEffect(() => { loadDevelopers(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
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
    setFilters({ ...filters, sort_by: key as ComponentListParams['sort_by'], order: newOrder });
  };

  const openCreateModal = () => {
    setEditItem(null);
    setFormData({ name: '', component_type: 'functional', state_type: 'local_state', complexity: 5, estimated_hours: 8, priority: 'medium' });
    setModalOpen(true);
  };

  const openEditModal = (item: ComponentResponse) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      component_type: item.component_type,
      state_type: item.state_type,
      complexity: item.complexity,
      estimated_hours: item.estimated_hours,
      priority: item.priority,
      dependent_components: item.dependent_components,
      assignee_id: item.assignee_id,
      notes: item.notes || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...formData };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(formData);
        setToast('Component created');
      }
      setModalOpen(false);
      loadComponents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadComponents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: ComponentUpdate['status']) => {
    try {
      await update_component(id, { status });
      setStatusDropdown(null);
      loadComponents();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'component_type', header: 'Type', render: v => <span className={`pill ${typeColors[v as string]}`}>{String(v)}</span> },
    { key: 'state_type', header: 'State', render: v => <span className={`pill ${stateColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity', sortable: true },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityColors[v as string]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', sortable: true, render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${statusColors[v as string]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {COMPONENT_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'assignee_name', header: 'Assignee', render: v => v || '-' },
    { key: 'estimated_hours', header: 'Est. Hours', sortable: true },
    { key: 'actual_hours', header: 'Actual Hours', render: v => v ?? '-' }
  ];

  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search components..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_type || ''} onChange={e => handleFilterChange('component_type', e.target.value)}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.state_type || ''} onChange={e => handleFilterChange('state_type', e.target.value)}>
          <option value="">All State Types</option>
          {STATE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={e => handleFilterChange('assignee_id', e.target.value)}>
          <option value="">All Assignees</option>
          {developers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : (
        <>
          <DataTable
            data={components}
            columns={columns}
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
            <div className="pagination-info">Showing {components.length} of {total} components</div>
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
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Component Type</label>
                    <select className="form-select" value={formData.component_type} onChange={e => setFormData({ ...formData, component_type: e.target.value as ComponentCreate['component_type'] })} required>
                      {COMPONENT_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">State Type</label>
                    <select className="form-select" value={formData.state_type} onChange={e => setFormData({ ...formData, state_type: e.target.value as ComponentCreate['state_type'] })} required>
                      {STATE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Complexity (1-10)</label>
                    <input type="number" className="form-input" min={1} max={10} value={formData.complexity} onChange={e => setFormData({ ...formData, complexity: Number(e.target.value) })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Estimated Hours</label>
                    <input type="number" className="form-input" min={0.5} step={0.5} value={formData.estimated_hours} onChange={e => setFormData({ ...formData, estimated_hours: Number(e.target.value) })} required />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={formData.priority || 'medium'} onChange={e => setFormData({ ...formData, priority: e.target.value as ComponentCreate['priority'] })}>
                      {PRIORITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dependent Components</label>
                    <input type="number" className="form-input" min={0} value={formData.dependent_components || 0} onChange={e => setFormData({ ...formData, dependent_components: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={formData.assignee_id || ''} onChange={e => setFormData({ ...formData, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {developers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={formData.notes || ''} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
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