import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, MigrationStatus, ComponentType, StateType, Priority } from '../types';
import { COMPONENT_TYPE_OPTIONS, STATE_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const getStatusPillClass = (status: MigrationStatus) => {
  const map: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
  return map[status];
};

const getPriorityPillClass = (p: Priority) => {
  const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p];
};

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    component_type: (searchParams.get('component_type') as ComponentType) || undefined,
    state_type: (searchParams.get('state_type') as StateType) || undefined,
    migration_status: (searchParams.get('migration_status') as MigrationStatus) || undefined,
    phase: searchParams.get('phase') ? Number(searchParams.get('phase')) : undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20,
  });

  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    description: '',
    component_type: 'functional',
    state_type: 'local',
    migration_status: 'pending',
    phase: 1,
    priority: 'medium',
    typescript_coverage: 0,
    react_path: '',
    angular_path: '',
    notes: '',
  });

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const handleSort = (key: string) => {
    setFilters((f) => ({
      ...f,
      sort_by: key as ComponentListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters((f) => ({ ...f, page }));
  };

  const clearFilters = () => {
    setFilters({ sort_by: 'name', order: 'asc', page: 1, page_size: 20 });
    setSearchParams({});
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      name: '',
      description: '',
      component_type: 'functional',
      state_type: 'local',
      migration_status: 'pending',
      phase: 1,
      priority: 'medium',
      typescript_coverage: 0,
      react_path: '',
      angular_path: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      component_type: item.component_type,
      state_type: item.state_type,
      migration_status: item.migration_status,
      phase: item.phase,
      priority: item.priority,
      typescript_coverage: item.typescript_coverage,
      react_path: item.react_path,
      angular_path: item.angular_path || '',
      notes: item.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: (v) => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'state_type', header: 'State', render: (v) => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'migration_status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as MigrationStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'phase', header: 'Phase' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityPillClass(v as Priority)}`}>{String(v)}</span> },
    { key: 'typescript_coverage', header: 'TS Coverage', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'react_path', header: 'React Path' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input type="text" className="filter-input" placeholder="Search by name..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
          <select className="filter-select" value={filters.component_type || ''} onChange={(e) => handleFilterChange('component_type', e.target.value)}>
            <option value="">All Types</option>
            {COMPONENT_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select className="filter-select" value={filters.state_type || ''} onChange={(e) => handleFilterChange('state_type', e.target.value)}>
            <option value="">All States</option>
            {STATE_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select className="filter-select" value={filters.migration_status || ''} onChange={(e) => handleFilterChange('migration_status', e.target.value)}>
            <option value="">All Statuses</option>
            {MIGRATION_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.phase?.toString() || ''} onChange={(e) => handleFilterChange('phase', e.target.value)}>
            <option value="">All Phases</option>
            {[1,2,3,4,5,6,7,8].map((p) => <option key={p} value={p}>Phase {p}</option>)}
          </select>
          <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear Filters</button>
        </div>
        {loading ? (
          <div className="loading">Loading components...</div>
        ) : error ? (
          <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>
        ) : components.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No components found</p>
            <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
          </div>
        ) : (
          <>
            <DataTable
              data={components}
              columns={columns}
              sortBy={filters.sort_by}
              order={filters.order}
              onSort={handleSort}
              actions={(row) => (
                <>
                  <button className="btn btn-icon btn-sm" title="View" onClick={() => navigate(`/components/${row.id}`)}>👁</button>
                  <button className="btn btn-icon btn-sm" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
                  <button className="btn btn-icon btn-sm" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <div className="pagination-info">Showing {components.length} of {total} components</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => handlePageChange((filters.page || 1) - 1)}>Previous</button>
                <span style={{ padding: '0 1rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => handlePageChange((filters.page || 1) + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Component Type</label>
                  <select className="form-select" value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>
                    {COMPONENT_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">State Type</label>
                  <select className="form-select" value={form.state_type} onChange={(e) => setForm({ ...form, state_type: e.target.value as StateType })}>
                    {STATE_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {[1,2,3,4,5,6,7,8].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Migration Status</label>
                  <select className="form-select" value={form.migration_status} onChange={(e) => setForm({ ...form, migration_status: e.target.value as MigrationStatus })}>
                    {MIGRATION_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">TypeScript Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.typescript_coverage || 0} onChange={(e) => setForm({ ...form, typescript_coverage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">React Path</label>
                <input type="text" className="form-input" value={form.react_path} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input type="text" className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}