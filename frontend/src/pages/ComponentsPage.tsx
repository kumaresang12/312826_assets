import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_waves } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, Wave, ComponentStatus, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<Component[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<Component | null>(null);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    library: searchParams.get('library') || '',
    page: 1,
    page_size: 20
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreate>({
    name: '',
    source_library: '',
    angular_path: '',
    wave_number: 1,
    status: 'pending',
    complexity: 'medium'
  });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [compRes, waveRes] = await Promise.all([
        list_components(params),
        list_waves()
      ]);
      setComponents(compRes.items);
      setTotal(compRes.total);
      setWaves(waveRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters.status, filters.wave, filters.page]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
      loadData({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleLibraryChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, library: value, page: 1 }));
      loadData({ ...filters, library: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    const newFilters = { ...filters, page: 1 };
    if (key === 'status') {
      newFilters.status = value ? value as ComponentStatus : undefined;
    } else if (key === 'wave') {
      newFilters.wave = value ? Number(value) : undefined;
    }
    setFilters(newFilters);
    const params = new URLSearchParams();
    if (newFilters.search) params.set('search', newFilters.search);
    if (newFilters.status) params.set('status', newFilters.status);
    if (newFilters.wave) params.set('wave', String(newFilters.wave));
    if (newFilters.library) params.set('library', newFilters.library);
    setSearchParams(params);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_component(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', source_library: '', angular_path: '', wave_number: 1, status: 'pending', complexity: 'medium' });
      setToast('Component created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!editingComponent) return;
    setSaving(true);
    try {
      await update_component(editingComponent.id, editForm);
      setEditingComponent(null);
      setEditForm({});
      setToast('Component updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (comp: Component) => {
    if (!window.confirm(`Delete component "${comp.name}"?`)) return;
    try {
      await delete_component(comp.id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (comp: Component) => {
    setEditingComponent(comp);
    setEditForm({
      name: comp.name,
      description: comp.description || '',
      react_path: comp.react_path || '',
      status: comp.status,
      wave_number: comp.wave_number,
      complexity: comp.complexity,
      test_coverage: comp.test_coverage ?? undefined,
      visual_parity_score: comp.visual_parity_score ?? undefined,
      notes: comp.notes || ''
    });
  };

  const getCoverageClass = (val: number | null) => {
    if (val === null) return '';
    return val >= 80 ? 'green' : val >= 50 ? 'yellow' : 'red';
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_library', header: 'Library' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'wave_number', header: 'Wave', render: (v) => `Wave ${v}` },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'test_coverage', header: 'Coverage', render: (v) => {
      const val = v as number | null;
      if (val === null) return '-';
      return (
        <div className="coverage-display">
          <div className="coverage-bar">
            <div className="progress-bar">
              <div className={`progress-fill ${getCoverageClass(val)}`} style={{ width: `${val}%` }}></div>
            </div>
          </div>
          <span className="coverage-text">{val.toFixed(0)}%</span>
        </div>
      );
    }},
    { key: 'visual_parity_score', header: 'Visual Parity', render: (v) => {
      const val = v as number | null;
      if (val === null) return '-';
      return <span style={{ color: val >= 98 ? 'var(--success)' : 'var(--danger)' }}>{val.toFixed(1)}%</span>;
    }},
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name..."
            defaultValue={filters.search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select
            className="filter-select"
            value={filters.wave || ''}
            onChange={e => handleFilterChange('wave', e.target.value)}
          >
            <option value="">All</option>
            {[1,2,3,4,5].map(w => <option key={w} value={w}>Wave {w}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Library</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Filter by library..."
            defaultValue={filters.library}
            onChange={e => handleLibraryChange(e.target.value)}
          />
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading"><span className="spinner"></span>Loading components...</div>
      ) : (
        <>
          <DataTable
            data={components}
            columns={columns}
            actions={(comp) => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/components/${comp.id}`)}>View</button>
                <button className="btn btn-icon" onClick={() => openEditModal(comp)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(comp)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--gray-500)', fontSize: '0.875rem' }}>
            Showing {components.length} of {total} components
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Component</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm({...createForm, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({...createForm, description: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Library <span className="required">*</span></label>
                <input className="form-input" value={createForm.source_library} onChange={e => setCreateForm({...createForm, source_library: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path <span className="required">*</span></label>
                <input className="form-input" value={createForm.angular_path} onChange={e => setCreateForm({...createForm, angular_path: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={createForm.react_path || ''} onChange={e => setCreateForm({...createForm, react_path: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave Number <span className="required">*</span></label>
                <select className="form-select" value={createForm.wave_number} onChange={e => setCreateForm({...createForm, wave_number: Number(e.target.value)})}>
                  {[1,2,3,4,5].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={createForm.wave_id || ''} onChange={e => setCreateForm({...createForm, wave_id: e.target.value || undefined})}>
                  <option value="">Select wave...</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={createForm.complexity || 'medium'} onChange={e => setCreateForm({...createForm, complexity: e.target.value as Complexity})}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm({...createForm, notes: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name || !createForm.source_library || !createForm.angular_path}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingComponent && (
        <div className="modal-overlay" onClick={() => setEditingComponent(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setEditingComponent(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm({...editForm, react_path: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as ComponentStatus})}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave Number</label>
                <select className="form-select" value={editForm.wave_number || 1} onChange={e => setEditForm({...editForm, wave_number: Number(e.target.value)})}>
                  {[1,2,3,4,5].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || 'medium'} onChange={e => setEditForm({...editForm, complexity: e.target.value as Complexity})}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.test_coverage ?? ''} onChange={e => setEditForm({...editForm, test_coverage: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Visual Parity Score (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.visual_parity_score ?? ''} onChange={e => setEditForm({...editForm, visual_parity_score: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({...editForm, notes: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingComponent(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}