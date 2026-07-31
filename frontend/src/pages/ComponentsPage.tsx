import { useState, useEffect } from 'react';
import { list_components, list_waves, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, WaveResponse, ComponentStatus, Complexity, ComponentListParams } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editComponent, setEditComponent] = useState<ComponentResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    wave_id: '',
    angular_path: '',
    react_path: '',
    complexity: 'medium',
    description: '',
    assignee: '',
  });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const loadComponents = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(params);
      setComponents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadComponents(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300));
  };
  const handleCreate = async () => {
    try {
      const created = await create_component({
        ...form,
        react_path: form.react_path || undefined,
        description: form.description || undefined,
        assignee: form.assignee || undefined,
      });
      setComponents([...components, created]);
      setShowModal(false);
      setForm({ name: '', wave_id: '', angular_path: '', react_path: '', complexity: 'medium', description: '', assignee: '' });
      setToast('Component created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editComponent) return;
    try {
      const updated = await update_component(editComponent.id, editForm);
      setComponents(components.map((c) => (c.id === updated.id ? updated : c)));
      setEditComponent(null);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter((c) => c.id !== id));
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (component: ComponentResponse) => {
    setEditComponent(component);
    setEditForm({
      name: component.name,
      wave_id: component.wave_id,
      angular_path: component.angular_path,
      react_path: component.react_path || '',
      complexity: component.complexity,
      status: component.status,
      assignee: component.assignee || '',
      notes: component.notes || '',
      description: component.description || '',
    });
  };
  const getStatusPillClass = (status: ComponentStatus) => {
    switch (status) {
      case 'pending': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'migrated': return 'pill-yellow';
      case 'testing': return 'pill-purple';
      case 'verified': return 'pill-green';
      default: return 'pill-gray';
    }
  };
  const getComplexityPillClass = (complexity: Complexity) => {
    switch (complexity) {
      case 'low': return 'pill-green';
      case 'medium': return 'pill-yellow';
      case 'high': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill ${getComplexityPillClass(v as Complexity)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as ComponentStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'angular_path', header: 'Angular Path', render: (v) => <code style={{ fontSize: '0.75rem' }}>{String(v)}</code> },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  const renderPagination = () => {
    const pages: number[] = [];
    for (let i = 1; i <= totalPages; i++) pages.push(i);
    return (
      <div className="pagination">
        <div className="pagination-info">
          Showing {components.length} of {total} components
        </div>
        <div className="pagination-controls">
          <select className="select" value={filters.page_size} onChange={(e) => setFilters({ ...filters, page_size: Number(e.target.value), page: 1 })}>
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>
          <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>←</button>
          {pages.slice(Math.max(0, (filters.page || 1) - 3), (filters.page || 1) + 2).map((p) => (
            <button key={p} className={`pagination-btn ${p === filters.page ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>
          ))}
          <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>→</button>
        </div>
      </div>
    );
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search components..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={(e) => setFilters({ ...filters, wave_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Waves</option>
            {waves.map((w) => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as ComponentStatus | undefined, page: 1 })}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="select" value={filters.complexity || ''} onChange={(e) => setFilters({ ...filters, complexity: (e.target.value || undefined) as Complexity | undefined, page: 1 })}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading components...</div>
      ) : components.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">No components found</div>
            <div className="empty-state-text">Create your first component or adjust filters.</div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Component</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <DataTable data={components} columns={columns} actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn-icon delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
          {renderPagination()}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Component</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave_id} onChange={(e) => setForm({ ...form, wave_id: e.target.value })}>
                  <option value="">Select a wave</option>
                  {waves.map((w) => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editComponent && (
        <div className="modal-overlay" onClick={() => setEditComponent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setEditComponent(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={editForm.wave_id || ''} onChange={(e) => setEditForm({ ...editForm, wave_id: e.target.value })}>
                  {waves.map((w) => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={editForm.angular_path || ''} onChange={(e) => setEditForm({ ...editForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={editForm.react_path || ''} onChange={(e) => setEditForm({ ...editForm, react_path: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={editForm.complexity || ''} onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as Complexity })}>
                    {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditComponent(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}