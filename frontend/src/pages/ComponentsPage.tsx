import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_phases } from '../api-client';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentStatus, ComponentType, PhaseResponse, ComponentListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({ search: searchParams.get('search') || '', phase_id: searchParams.get('phase_id') || '', status: (searchParams.get('status') as ComponentStatus) || undefined, component_type: (searchParams.get('component_type') as ComponentType) || undefined, sort_by: 'name', order: 'asc', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', component_type: 'shared', phase_id: '', status: 'pending', test_coverage: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [inlineDropdown, setInlineDropdown] = useState<{ id: string; field: string } | null>(null);
  const loadComponents = async (params: ComponentListParams) => {
    try {
      setLoading(true);
      const cleanParams: ComponentListParams = {};
      if (params.search) cleanParams.search = params.search;
      if (params.phase_id) cleanParams.phase_id = params.phase_id;
      if (params.status) cleanParams.status = params.status;
      if (params.component_type) cleanParams.component_type = params.component_type;
      if (params.sort_by) cleanParams.sort_by = params.sort_by;
      if (params.order) cleanParams.order = params.order;
      cleanParams.page = params.page || 1;
      cleanParams.page_size = params.page_size || 20;
      const data = await list_components(cleanParams);
      setComponents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadPhases = async () => {
      try {
        const data = await list_phases();
        setPhases(data);
      } catch (e) {
        console.error(e);
      }
    };
    loadPhases();
  }, []);
  useEffect(() => { loadComponents(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditingComponent(null);
    setForm({ name: '', component_type: 'shared', phase_id: phases[0]?.id || '', status: 'pending', test_coverage: 0 });
    setModalOpen(true);
  };
  const openEdit = (comp: ComponentResponse) => {
    setEditingComponent(comp);
    setForm({ name: comp.name, angular_path: comp.angular_path || '', react_path: comp.react_path || '', component_type: comp.component_type, phase_id: comp.phase_id, status: comp.status, test_coverage: comp.test_coverage, notes: comp.notes || '' });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingComponent) {
        const updated = await update_component(editingComponent.id, form as ComponentUpdate);
        setComponents(components.map(c => c.id === updated.id ? updated : c));
        setToast('Component updated');
      } else {
        await create_component(form);
        loadComponents(filters);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (comp: ComponentResponse) => {
    if (!window.confirm(`Delete component "${comp.name}"?`)) return;
    try {
      await delete_component(comp.id);
      setComponents(components.filter(c => c.id !== comp.id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleInlineStatusChange = async (comp: ComponentResponse, newStatus: ComponentStatus) => {
    try {
      const updated = await update_component(comp.id, { status: newStatus });
      setComponents(components.map(c => c.id === updated.id ? updated : c));
      setInlineDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSort = (key: keyof ComponentResponse) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    setFilters({ ...filters, sort_by: String(key), order: newOrder, page: 1 });
  };
  const getStatusPill = (status: ComponentStatus, comp: ComponentResponse) => {
    const colors: Record<ComponentStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-teal', testing: 'pill-orange', verified: 'pill-green' };
    return (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${colors[status]}`} onClick={(e) => { e.stopPropagation(); setInlineDropdown(inlineDropdown?.id === comp.id ? null : { id: comp.id, field: 'status' }); }}>{status.replace('_', ' ')}</span>
        {inlineDropdown?.id === comp.id && inlineDropdown?.field === 'status' && (
          <div className="inline-dropdown" onClick={(e) => e.stopPropagation()}>
            {COMPONENT_STATUS_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleInlineStatusChange(comp, s)}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    );
  };
  const getTypePill = (type: ComponentType) => {
    const colors: Record<ComponentType, string> = { shared: 'pill-purple', presentational: 'pill-blue', container: 'pill-teal', feature: 'pill-indigo' };
    return <span className={`pill ${colors[type]}`}>{type}</span>;
  };
  const getCoverageBadge = (coverage: number) => {
    let cls = 'coverage-low';
    if (coverage >= 80) cls = 'coverage-high';
    else if (coverage >= 50) cls = 'coverage-medium';
    return <span className={`coverage-badge ${cls}`}>{coverage}%</span>;
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: (v) => getTypePill(v as ComponentType) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status, row) },
    { key: 'phase_name', header: 'Phase' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => getCoverageBadge(v as number) },
    { key: 'defect_count', header: 'Defects', render: (v) => <span style={{ color: (v as number) > 0 ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>{String(v)}</span> },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div onClick={() => setInlineDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input type="text" className="form-input" placeholder="Search components..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Phase</label>
          <select className="form-select" value={filters.phase_id || ''} onChange={(e) => setFilters({ ...filters, phase_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as ComponentStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Type</label>
          <select className="form-select" value={filters.component_type || ''} onChange={(e) => setFilters({ ...filters, component_type: (e.target.value as ComponentType) || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading components...</div> : error ? <div className="empty-state card"><h3>Error</h3><p>{error}</p></div> : components.length === 0 ? (
        <div className="empty-state card">
          <h3>No components found</h3>
          <p>Add a component to start tracking your migration.</p>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
        </div>
      ) : (
        <>
          <DataTable data={components} columns={columns} keyExtractor={(row) => row.id} onSort={handleSort} sortBy={filters.sort_by as keyof ComponentResponse} sortOrder={filters.order as 'asc' | 'desc'} />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>← Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (p > totalPages) return null;
              return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>;
            })}
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next →</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Create Component'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input type="text" className="form-input" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" maxLength={255} value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" maxLength={255} value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select className="form-select" value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })} required>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phase *</label>
                  <select className="form-select" value={form.phase_id} onChange={(e) => setForm({ ...form, phase_id: e.target.value })} required>
                    <option value="">Select phase...</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.test_coverage} onChange={(e) => setForm({ ...form, test_coverage: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" maxLength={2000} value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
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