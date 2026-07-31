import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, list_phases, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, ComponentComplexity, PhaseResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', phase_id: '', complexity: 'medium' });
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    phase_id: searchParams.get('phase_id') || '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    complexity: (searchParams.get('complexity') as ComponentComplexity) || undefined,
  });
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => { loadPhases(); }, []);
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadPhases = async () => {
    try {
      const p = await list_phases();
      setPhases(p);
    } catch (e) { console.error(e); }
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const params: ComponentListParams = { ...filters, page, page_size: pageSize };
      Object.keys(params).forEach(k => { if (params[k as keyof ComponentListParams] === '' || params[k as keyof ComponentListParams] === undefined) delete params[k as keyof ComponentListParams]; });
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    setDebounceTimer(setTimeout(() => {
      setFilters({ ...filters, search: value });
      setPage(1);
      updateSearchParams({ ...filters, search: value });
    }, 300));
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    setPage(1);
    updateSearchParams(newFilters);
  };
  const updateSearchParams = (f: ComponentListParams) => {
    const params = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) params.set(k, v); });
    setSearchParams(params);
  };
  const openCreateModal = () => {
    setEditingComponent(null);
    setForm({ name: '', angular_path: '', phase_id: phases[0]?.id || '', complexity: 'medium' });
    setModalOpen(true);
  };
  const openEditModal = (comp: ComponentResponse) => {
    setEditingComponent(comp);
    setForm({ name: comp.name, angular_path: comp.angular_path, react_path: comp.react_path || '', phase_id: comp.phase_id, complexity: comp.complexity, estimated_hours: comp.estimated_hours || undefined, notes: comp.notes || '' });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingComponent) {
        const data: ComponentUpdate = { name: form.name, react_path: form.react_path || undefined, phase_id: form.phase_id, complexity: form.complexity, estimated_hours: form.estimated_hours, notes: form.notes || undefined };
        await update_component(editingComponent.id, data);
        setToast('Component updated');
      } else {
        const data: ComponentCreate = { name: form.name, angular_path: form.angular_path, phase_id: form.phase_id, complexity: form.complexity };
        if (form.react_path) data.react_path = form.react_path;
        if (form.notes) data.notes = form.notes;
        if (form.estimated_hours) data.estimated_hours = form.estimated_hours;
        await create_component(data);
        setToast('Component created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (comp: ComponentResponse) => {
    if (!window.confirm(`Delete component "${comp.name}"?`)) return;
    try {
      await delete_component(comp.id);
      setToast('Component deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (comp: ComponentResponse, status: ComponentStatus) => {
    try {
      await update_component(comp.id, { status });
      setStatusDropdown(null);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: ComponentStatus, compId: string) => {
    const classes: Record<ComponentStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green' };
    const labels: Record<ComponentStatus, string> = { pending: 'Pending', in_progress: 'In Progress', testing: 'Testing', completed: 'Completed' };
    return (
      <div className="inline-dropdown">
        <span className={`pill ${classes[status]}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === compId ? null : compId)}>{labels[status]}</span>
        {statusDropdown === compId && (
          <div className="inline-dropdown-menu">
            {COMPONENT_STATUS_OPTIONS.map(s => (
              <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(components.find(c => c.id === compId)!, s)}>{labels[s]}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const getComplexityPill = (complexity: ComponentComplexity) => {
    const classes: Record<ComponentComplexity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${classes[complexity]}`}>{complexity}</span>;
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase_name', header: 'Phase' },
    { key: 'angular_path', header: 'Angular Path', render: v => <code style={{ fontSize: '0.75rem' }}>{String(v)}</code> },
    { key: 'react_path', header: 'React Path', render: v => v ? <code style={{ fontSize: '0.75rem' }}>{String(v)}</code> : '-' },
    { key: 'complexity', header: 'Complexity', render: (_, row) => getComplexityPill(row.complexity) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status, row.id) },
    { key: 'test_coverage', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: v => v !== null ? String(v) : '-' },
    { key: 'actual_hours', header: 'Act. Hours', render: v => v !== null ? String(v) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search components..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.phase_id || ''} onChange={e => handleFilterChange('phase_id', e.target.value)}>
          <option value="">All Phases</option>
          {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={e => handleFilterChange('complexity', e.target.value)}>
          <option value="">All Complexity</option>
          {COMPONENT_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<ComponentResponse> data={components} columns={columns} loading={loading} emptyMessage="No components found" />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {startItem}-{endItem} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next →</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingComponent ? 'Edit Component' : 'Create Component'}</h3>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={100} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Angular Path</label>
                  <input type="text" className="form-input" value={form.angular_path || ''} onChange={e => setForm({ ...form, angular_path: e.target.value })} maxLength={255} required />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} maxLength={255} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select className="form-select" value={form.phase_id || ''} onChange={e => setForm({ ...form, phase_id: e.target.value })} required>
                    <option value="">Select Phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Complexity</label>
                  <select className="form-select" value={form.complexity || 'medium'} onChange={e => setForm({ ...form, complexity: e.target.value as ComponentComplexity })} required>
                    {COMPONENT_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} step="0.5" />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={2000} />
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