import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_migration_waves } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, ComponentType, MigrationWaveResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: ComponentStatus) => {
  switch (s) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'testing': return 'pill pill-purple';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
  }
};
export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<MigrationWaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    wave_id: searchParams.get('wave_id') || undefined,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    component_type: (searchParams.get('component_type') as ComponentType) || undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [formData, setFormData] = useState<ComponentCreate>({ name: '', component_type: 'page', wave_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadWaves = async () => {
      try {
        const res = await list_migration_waves({ page_size: 100 });
        setWaves(res.items);
      } catch (e) { console.error(e); }
    };
    loadWaves();
  }, []);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
      setSearchParams(p => { if (value) p.set('search', value); else p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    setSearchParams(p => { if (value) p.set(key, value); else p.delete(key); return p; });
  };
  const openCreateModal = () => {
    setEditItem(null);
    setFormData({ name: '', component_type: 'page', wave_id: waves[0]?.id || '', status: 'pending', priority: 3, analytics_integrated: false });
    setModalOpen(true);
  };
  const openEditModal = (item: ComponentResponse) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      component_type: item.component_type,
      legacy_path: item.legacy_path || '',
      wave_id: item.wave_id,
      status: item.status,
      priority: item.priority,
      analytics_integrated: item.analytics_integrated
    });
    setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setEditItem(null); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...formData, notes: (formData as ComponentUpdate).notes };
        const updated = await update_component(editItem.id, updateData);
        setComponents(cs => cs.map(c => c.id === updated.id ? updated : c));
        showToast('Component updated', 'success');
      } else {
        const created = await create_component(formData);
        setComponents(cs => [created, ...cs]);
        showToast('Component created', 'success');
      }
      closeModal();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(cs => cs.filter(c => c.id !== id));
      showToast('Component deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="table-link" onClick={() => openEditModal(row)}>{row.name}</span> },
    { key: 'component_type', header: 'Type', render: (v) => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'wave_name', header: 'Wave' },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as ComponentStatus)}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`priority-badge priority-${v}`}>{String(v)}</span> },
    { key: 'analytics_integrated', header: 'Analytics', render: (v) => v ? <span className="check-icon">✓</span> : <span className="dash-icon">—</span> },
    { key: 'defect_count', header: 'Defects' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search components..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.wave_id || ''} onChange={e => handleFilterChange('wave_id', e.target.value)}>
          <option value="">All Waves</option>
          {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_type || ''} onChange={e => handleFilterChange('component_type', e.target.value)}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={components} columns={columns} keyField="id" loading={loading} emptyMessage="No components found." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {components.length} of {total} items</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Component Type</label>
                  <select className="form-select" value={formData.component_type} onChange={e => setFormData(f => ({ ...f, component_type: e.target.value as ComponentType }))} required>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Legacy Path</label>
                  <input type="text" className="form-input" value={formData.legacy_path || ''} onChange={e => setFormData(f => ({ ...f, legacy_path: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Migration Wave</label>
                  <select className="form-select" value={formData.wave_id} onChange={e => setFormData(f => ({ ...f, wave_id: e.target.value }))} required>
                    <option value="">Select Wave</option>
                    {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={formData.status || 'pending'} onChange={e => setFormData(f => ({ ...f, status: e.target.value as ComponentStatus }))}>
                      {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Priority (1=Highest, 5=Lowest)</label>
                  <input type="number" className="form-input" min={1} max={5} value={formData.priority || 3} onChange={e => setFormData(f => ({ ...f, priority: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.analytics_integrated || false} onChange={e => setFormData(f => ({ ...f, analytics_integrated: e.target.checked }))} />
                    Analytics Integrated
                  </label>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={(formData as ComponentUpdate).notes || ''} onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}