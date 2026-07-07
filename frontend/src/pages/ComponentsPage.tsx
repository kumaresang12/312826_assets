import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_components, create_component, update_component, delete_component, get_modules } from '../api-client';
import type { ComponentResponse, ComponentRequest, ComponentListParams, ModuleResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    status: (searchParams.get('status') as any) || '',
    module_id: searchParams.get('module_id') || '',
    priority: (searchParams.get('priority') as any) || '',
    search: searchParams.get('search') || '',
    page: Number(searchParams.get('page')) || 1,
    page_size: Number(searchParams.get('page_size')) || 20
  });
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    advanced: false
  });
  const [form, setForm] = useState<ComponentRequest>({
    name: '',
    angular_path: '',
    module_id: '',
    priority: 'P3',
    complexity: 'low',
    status: 'pending',
    memory_leak_issue: false,
    has_onpush: false,
    react_path: null,
    notes: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadModules();
  }, []);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      loadComponents(filters);
    }, 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [filters]);

  const loadComponents = async (params: ComponentListParams) => {
    try {
      setLoading(true);
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, v]) => v !== undefined && v !== '')
      );
      const response = await get_components(cleanParams);
      setComponents(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const response = await get_modules({ page_size: 100 });
      setModules(response.items);
    } catch (err) {
      console.error('Failed to load modules:', err);
    }
  };

  const handleFilterChange = (key: keyof ComponentListParams, value: any) => {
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newComponent = await create_component(form);
      setComponents([...components, newComponent]);
      setShowModal(false);
      resetForm();
      setToast('Component created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComponent) return;
    try {
      const updated = await update_component(editingComponent.id, form);
      setComponents(components.map(c => c.id === updated.id ? updated : c));
      setShowModal(false);
      setEditingComponent(null);
      resetForm();
      setToast('Component updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter(c => c.id !== id));
      setToast('Component deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleQuickStatusUpdate = async (id: string, status: ComponentResponse['status']) => {
    try {
      const component = components.find(c => c.id === id);
      if (!component) return;
      
      const request: ComponentRequest = {
        name: component.name,
        angular_path: component.angular_path,
        react_path: component.react_path,
        module_id: component.module_id,
        priority: component.priority,
        complexity: component.complexity,
        status,
        memory_leak_issue: component.memory_leak_issue,
        has_onpush: component.has_onpush,
        notes: component.notes
      };
      
      const updated = await update_component(id, request);
      setComponents(components.map(c => c.id === updated.id ? updated : c));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (component: ComponentResponse) => {
    setEditingComponent(component);
    setForm({
      name: component.name,
      angular_path: component.angular_path,
      react_path: component.react_path,
      module_id: component.module_id,
      priority: component.priority,
      complexity: component.complexity,
      status: component.status,
      memory_leak_issue: component.memory_leak_issue,
      has_onpush: component.has_onpush,
      notes: component.notes
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      name: '',
      angular_path: '',
      module_id: '',
      priority: 'P3',
      complexity: 'low',
      status: 'pending',
      memory_leak_issue: false,
      has_onpush: false,
      react_path: null,
      notes: null
    });
  };

  const getModuleName = (moduleId: string) => {
    const module = modules.find(m => m.id === moduleId);
    return module?.name || 'Unknown';
  };

  const getStatusBadgeClass = (status: string) => {
    const map: Record<string, string> = {
      pending: 'badge-pending',
      in_progress: 'badge-in-progress',
      completed: 'badge-completed',
      blocked: 'badge-blocked'
    };
    return map[status] || 'badge-pending';
  };

  const getPriorityBadgeClass = (priority: string) => {
    const map: Record<string, string> = {
      P1: 'badge-p1',
      P2: 'badge-p2',
      P3: 'badge-p3'
    };
    return map[priority] || 'badge-p3';
  };

  const columns: Column<ComponentResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (_, row) => (
        <div>
          {row.name}
          {row.memory_leak_issue && <span className="flag-icon flag-memory" title="Memory Leak Issue"></span>}
          {row.has_onpush && <span className="flag-icon flag-onpush" title="Has OnPush"></span>}
        </div>
      )
    },
    {
      key: 'module_id',
      header: 'Module',
      render: (value) => getModuleName(String(value))
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value, row) => (
        <select 
          value={String(value)}
          onChange={(e) => handleQuickStatusUpdate(row.id, row.status)}
          className={`badge ${getPriorityBadgeClass(String(value))}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      )
    },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (value) => <span className="badge">{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          value={String(value)}
          onChange={(e) => handleQuickStatusUpdate(row.id, e.target.value as ComponentResponse['status'])}
          className={`badge ${getStatusBadgeClass(String(value))}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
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
        <h1 className="page-title">Components</h1>
        <button onClick={() => setShowModal(true)} className="button button-primary">
          + Add Component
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
                placeholder="Search components..."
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
                {COMPONENT_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="form-select"
                value={filters.priority || ''}
                onChange={(e) => handleFilterChange('priority', e.target.value)}
              >
                <option value="">All</option>
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Module</label>
              <select
                className="form-select"
                value={filters.module_id || ''}
                onChange={(e) => handleFilterChange('module_id', e.target.value)}
              >
                <option value="">All</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="loading">Loading components...</div>
      ) : error ? (
        <div className="card">Error: {error}</div>
      ) : (
        <DataTable data={components} columns={columns} />
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Create Component'}</h2>
              <button onClick={() => setShowModal(false)} className="icon-button">✕</button>
            </div>
            
            <form onSubmit={editingComponent ? handleEdit : handleCreate}>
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
                  <label className="form-label">Angular Path *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.angular_path}
                    onChange={(e) => setForm({...form, angular_path: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.react_path || ''}
                    onChange={(e) => setForm({...form, react_path: e.target.value || null})}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Module *</label>
                  <select
                    className="form-select"
                    value={form.module_id}
                    onChange={(e) => setForm({...form, module_id: e.target.value})}
                    required
                  >
                    <option value="">Select module...</option>
                    {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({...form, priority: e.target.value as any})}
                    required
                  >
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Complexity *</label>
                  <select
                    className="form-select"
                    value={form.complexity}
                    onChange={(e) => setForm({...form, complexity: e.target.value as any})}
                    required
                  >
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="checkbox-group">
                  <div className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={form.memory_leak_issue}
                      onChange={(e) => setForm({...form, memory_leak_issue: e.target.checked})}
                    />
                    <label>Memory Leak Issue</label>
                  </div>

                  <div className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={form.has_onpush}
                      onChange={(e) => setForm({...form, has_onpush: e.target.checked})}
                    />
                    <label>Has OnPush</label>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={form.notes || ''}
                    onChange={(e) => setForm({...form, notes: e.target.value || null})}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="button button-secondary">
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  {editingComponent ? 'Update' : 'Create'}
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