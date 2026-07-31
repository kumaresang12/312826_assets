import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, list_waves, create_component, update_component, delete_component } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, WaveResponse, ComponentStatus, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    page: 1,
    page_size: 20,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    wave_id: searchParams.get('wave_id') || undefined
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    angular_path: '',
    react_path: '',
    complexity: 'medium',
    status: 'pending',
    wave_id: '',
    estimated_hours: undefined,
    notes: ''
  });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_components(params);
      setComponents(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadWaves = async () => {
      try {
        const data = await list_waves({ page_size: 100 });
        setWaves(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadWaves();
  }, []);

  useEffect(() => {
    loadData(filters);
    const newParams = new URLSearchParams();
    if (filters.status) newParams.set('status', filters.status);
    if (filters.wave_id) newParams.set('wave_id', filters.wave_id);
    setSearchParams(newParams);
  }, [filters, setSearchParams]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value || undefined, page: 1 });
    }, 300));
  };

  const openCreateModal = () => {
    setEditingComponent(null);
    setForm({ name: '', angular_path: '', react_path: '', complexity: 'medium', status: 'pending', wave_id: '', estimated_hours: undefined, notes: '' });
    setModalOpen(true);
  };

  const openEditModal = (comp: ComponentResponse) => {
    setEditingComponent(comp);
    setForm({
      name: comp.name,
      angular_path: comp.angular_path,
      react_path: comp.react_path || '',
      complexity: comp.complexity,
      status: comp.status,
      wave_id: comp.wave_id || '',
      estimated_hours: comp.estimated_hours,
      notes: comp.notes || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, wave_id: form.wave_id || undefined };
    try {
      if (editingComponent) {
        const updated = await update_component(editingComponent.id, payload as ComponentUpdate);
        setComponents(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Component updated successfully');
      } else {
        const created = await create_component(payload);
        setComponents(prev => [...prev, created]);
        setTotal(prev => prev + 1);
        setToast('Component created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(prev => prev.filter(c => c.id !== id));
      setTotal(prev => prev - 1);
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (comp: ComponentResponse, newStatus: ComponentStatus) => {
    setStatusDropdown(null);
    try {
      const updated = await update_component(comp.id, { status: newStatus });
      setComponents(prev => prev.map(c => c.id === updated.id ? updated : c));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave', render: (val) => String(val ?? '-') },
    {
      key: 'status',
      header: 'Status',
      render: (val, row) => (
        <div style={{ position: 'relative' }}>
          <button className={`pill pill-${val} status-pill-btn`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
            {String(val).replace('_', ' ')}
          </button>
          {statusDropdown === row.id && (
            <div className="status-dropdown">
              {COMPONENT_STATUS_OPTIONS.map(s => (
                <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>
    },
    { key: 'estimated_hours', header: 'Est. Hours', render: (val) => val ? `${val}h` : '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: (val) => val ? `${val}h` : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search components..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value as ComponentStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="filter-select" value={filters.complexity || ''} onChange={e => setFilters({ ...filters, complexity: (e.target.value as Complexity) || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : <DataTable data={components} columns={columns} keyField="id" />}
      {!loading && total > (filters.page_size || 20) && (
        <div className="pagination">
          <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="pagination-btn" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} required maxLength={255} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path} onChange={e => setForm({ ...form, react_path: e.target.value })} maxLength={255} />
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })}>
                  <option value="">None</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min={0} step={0.5} value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={1000} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}