import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleRequest, ModuleListParams } from '../types';
import { MODULE_STATUS_OPTIONS, MICROFRONTEND_OPTIONS } from '../types';

export default function ModulesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [filters, setFilters] = useState<ModuleListParams>({
    status: (searchParams.get('status') as any) || '',
    microfrontend: [],
    search: searchParams.get('search') || '',
    page: Number(searchParams.get('page')) || 1,
    page_size: Number(searchParams.get('page_size')) || 20
  });
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    advanced: false
  });
  const [form, setForm] = useState<ModuleRequest>({
    name: '',
    angular_module_path: '',
    microfrontend: 'Dashboard',
    component_count: 0,
    status: 'not_started',
    react_module_path: null,
    bundle_size_kb: null,
    target_bundle_kb: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      loadModules({ ...filters, microfrontend: selectedAreas });
    }, 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [filters, selectedAreas]);

  const loadModules = async (params: ModuleListParams) => {
    try {
      setLoading(true);
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([k, v]) => {
          if (k === 'microfrontend') return Array.isArray(v) && v.length > 0;
          return v !== undefined && v !== '';
        })
      );
      const response = await get_modules(cleanParams);
      setModules(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof ModuleListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    
    const newParams = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        newParams.set(k, String(v));
      }
    });
    setSearchParams(newParams);
  };

  const handleMicrofrontendChange = (area: string, checked: boolean) => {
    const newSelected = checked 
      ? [...selectedAreas, area]
      : selectedAreas.filter(a => a !== area);
    setSelectedAreas(newSelected);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newModule = await create_module(form);
      setModules([...modules, newModule]);
      setShowModal(false);
      resetForm();
      setToast('Module created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModule) return;
    try {
      const updated = await update_module(editingModule.id, form);
      setModules(modules.map(m => m.id === updated.id ? updated : m));
      setShowModal(false);
      setEditingModule(null);
      resetForm();
      setToast('Module updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setModules(modules.filter(m => m.id !== id));
      setToast('Module deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleQuickStatusUpdate = async (id: string, status: ModuleResponse['status']) => {
    try {
      const module = modules.find(m => m.id === id);
      if (!module) return;
      
      const request: ModuleRequest = {
        name: module.name,
        angular_module_path: module.angular_module_path,
        react_module_path: module.react_module_path,
        microfrontend: module.microfrontend,
        component_count: module.component_count,
        status,
        bundle_size_kb: module.bundle_size_kb,
        target_bundle_kb: module.target_bundle_kb
      };
      
      const updated = await update_module(id, request);
      setModules(modules.map(m => m.id === updated.id ? updated : m));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (module: ModuleResponse) => {
    setEditingModule(module);
    setForm({
      name: module.name,
      angular_module_path: module.angular_module_path,
      react_module_path: module.react_module_path,
      microfrontend: module.microfrontend,
      component_count: module.component_count,
      status: module.status,
      bundle_size_kb: module.bundle_size_kb,
      target_bundle_kb: module.target_bundle_kb
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      name: '',
      angular_module_path: '',
      microfrontend: 'Dashboard',
      component_count: 0,
      status: 'not_started',
      react_module_path: null,
      bundle_size_kb: null,
      target_bundle_kb: null
    });
  };

  const getStatusBadgeClass = (status: string) => {
    const map: Record<string, string> = {
      not_started: 'badge-not-started',
      in_progress: 'badge-in-progress',
      completed: 'badge-completed'
    };
    return map[status] || 'badge-not-started';
  };

  const getMicrofrontendBadgeClass = (microfrontend: string) => {
    const map: Record<string, string> = {
      Auth: 'badge-auth',
      Dashboard: 'badge-dashboard',
      Policy: 'badge-policy',
      Claims: 'badge-claims',
      Admin: 'badge-admin'
    };
    return map[microfrontend] || 'badge-admin';
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'microfrontend',
      header: 'Microfrontend',
      render: (value) => <span className={`badge ${getMicrofrontendBadgeClass(String(value))}`}>{String(value)}</span>
    },
    { key: 'component_count', header: 'Components' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          value={String(value)}
          onChange={(e) => handleQuickStatusUpdate(row.id, e.target.value as ModuleResponse['status'])}
          className={`badge ${getStatusBadgeClass(String(value))}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'bundle_size_kb',
      header: 'Bundle Size',
      render: (value, row) => {
        if (!value) return '-';
        const bundleSize = Number(value);
        const targetBundle = row.target_bundle_kb ? Number(row.target_bundle_kb) : null;
        const reduction = targetBundle 
          ? ((bundleSize - targetBundle) / bundleSize * 100).toFixed(1)
          : null;
        return `${bundleSize}KB ${reduction ? `(${reduction}%)` : ''}`;
      }
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="icon-button">✏️</button>
          <button onClick={() => handleDelete(row.id)} className="icon-button">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button onClick={() => setShowModal(true)} className="button button-primary">
          + Add Module
        </button>
      </div>

      <div className="filters">
        <div className="filters-header" onClick={() => setOpenSections({...openSections, filters: !openSections.filters})}>
          <h3>Filters {openSections.filters ? '▼' : '▶'}</h3>
        </div>
        
        {openSections.filters && (
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Search modules..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All</option>
                {MODULE_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Microfrontend</label>
              <div className="checkbox-group">
                {MICROFRONTEND_OPTIONS.map(area => (
                  <div key={area} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={selectedAreas.includes(area)}
                      onChange={(e) => handleMicrofrontendChange(area, e.target.checked)}
                    />
                    <label>{area}</label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="loading">Loading modules...</div>
      ) : error ? (
        <div className="card">Error: {error}</div>
      ) : (
        <DataTable data={modules} columns={columns} />
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingModule ? 'Edit Module' : 'Create Module'}</h2>
              <button onClick={() => setShowModal(false)} className="icon-button">✕</button>
            </div>
            
            <form onSubmit={editingModule ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Angular Module Path *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.angular_module_path}
                    onChange={(e) => setForm({...form, angular_module_path: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">React Module Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.react_module_path || ''}
                    onChange={(e) => setForm({...form, react_module_path: e.target.value || null})}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Microfrontend *</label>
                  <select
                    className="form-select"
                    value={form.microfrontend}
                    onChange={(e) => setForm({...form, microfrontend: e.target.value as any})}
                    required
                  >
                    {MICROFRONTEND_OPTIONS.map(mf => <option key={mf} value={mf}>{mf}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Component Count *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.component_count}
                    onChange={(e) => setForm({...form, component_count: Number(e.target.value)})}
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Bundle Size (KB)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.bundle_size_kb || ''}
                    onChange={(e) => setForm({...form, bundle_size_kb: Number(e.target.value) || null})}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Target Bundle Size (KB)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.target_bundle_kb || ''}
                    onChange={(e) => setForm({...form, target_bundle_kb: Number(e.target.value) || null})}
                    min="0"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="button button-secondary">
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  {editingModule ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} className="icon-button">✕</button>
        </div>
      )}
    </div>
  );
}