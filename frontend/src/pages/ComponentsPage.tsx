import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_components, create_component, update_component, delete_component, list_waves } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentType, ComponentStatus, WaveResponse } from '../types';
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';
const typePillClass = (type: ComponentType): string => {
  const map: Record<ComponentType, string> = { presentational: 'pill-cyan', container: 'pill-indigo', service: 'pill-orange', directive: 'pill-pink', pipe: 'pill-teal' };
  return map[type] || 'pill-gray';
};
const statusPillClass = (status: ComponentStatus): string => {
  const map: Record<ComponentStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', verified: 'pill-purple' };
  return map[status] || 'pill-gray';
};
const coverageClass = (coverage: number): string => {
  if (coverage < 70) return 'coverage-low';
  if (coverage < 85) return 'coverage-medium';
  return 'coverage-high';
};
export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || undefined,
    wave_id: searchParams.get('wave_id') || undefined,
    component_type: (searchParams.get('component_type') as ComponentType) || undefined,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    angular_path: '',
    react_path: '',
    component_type: 'presentational',
    wave_id: '',
    status: 'pending',
    test_coverage: 0,
    notes: '',
  });
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaves = async () => {
    try {
      const res = await list_waves({ page_size: 100 });
      setWaves(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    const params: Record<string, string> = {};
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v && k !== 'page' && k !== 'page_size') params[k] = String(v);
    });
    setSearchParams(params);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      handleFilterChange('search', value);
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      name: '',
      angular_path: '',
      react_path: '',
      component_type: 'presentational',
      wave_id: waves.length > 0 ? waves[0].id : '',
      status: 'pending',
      test_coverage: 0,
      notes: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (comp: ComponentResponse) => {
    setEditItem(comp);
    setForm({
      name: comp.name,
      angular_path: comp.angular_path,
      react_path: comp.react_path || '',
      component_type: comp.component_type,
      wave_id: comp.wave_id,
      status: comp.status,
      test_coverage: comp.test_coverage,
      notes: comp.notes || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        const updated = await update_component(editItem.id, updateData);
        setComponents(components.map((c) => (c.id === updated.id ? updated : c)));
        setToast('Component updated successfully');
      } else {
        const created = await create_component(form);
        setComponents([...components, created]);
        setTotal(total + 1);
        setToast('Component created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter((c) => c.id !== id));
      setTotal(total - 1);
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'component_type',
      header: 'Type',
      render: (val) => <span className={`pill ${typePillClass(val as ComponentType)}`}>{val}</span>,
    },
    { key: 'wave_name', header: 'Wave' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${statusPillClass(val as ComponentStatus)}`}>{String(val).replace('_', ' ')}</span>,
    },
    {
      key: 'test_coverage',
      header: 'Coverage',
      render: (val) => <span className={coverageClass(val as number)}>{val}%</span>,
    },
    { key: 'defect_count', header: 'Defects' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search components..." defaultValue={filters.search || ''} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id || ''} onChange={(e) => handleFilterChange('wave_id', e.target.value)}>
            <option value="">All Waves</option>
            {waves.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.component_type || ''} onChange={(e) => handleFilterChange('component_type', e.target.value)}>
            <option value="">All Types</option>
            {COMPONENT_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={components}
          columns={columns}
          loading={loading}
          emptyMessage="No components found"
          emptyAction={<button className="btn btn-primary" onClick={openCreateModal}>Add your first component</button>}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {components.length} of {total}</span>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={150} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} maxLength={300} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path} onChange={(e) => setForm({ ...form, react_path: e.target.value })} maxLength={300} />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Type</label>
                <select className="form-select" value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>
                  {COMPONENT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave_id} onChange={(e) => setForm({ ...form, wave_id: e.target.value })}>
                  <option value="">Select a wave</option>
                  {waves.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" value={form.test_coverage} onChange={(e) => setForm({ ...form, test_coverage: Number(e.target.value) })} min={0} max={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={1000} />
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