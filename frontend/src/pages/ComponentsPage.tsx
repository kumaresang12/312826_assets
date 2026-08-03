import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_components, create_component, update_component, delete_component, list_waves } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, Complexity, WaveResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
export default function ComponentsPage() {
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({ status: searchParams.get('status') as ComponentStatus || undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editComponent, setEditComponent] = useState<ComponentResponse | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadComponents = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components({ ...params, page, page_size: 20 });
      setComponents(data.items);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadWaves = async () => {
      try {
        const data = await list_waves();
        setWaves(data);
      } catch (e) { /* ignore */ }
    };
    loadWaves();
  }, []);
  useEffect(() => {
    loadComponents(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setPage(1);
      setFilters({ ...filters, search: value || undefined });
    }, 300));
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
  const getStatusPill = (status: ComponentStatus) => {
    const colors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-purple', testing: 'pill-orange', verified: 'pill-green' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getCoverageCell = (value: number | null) => {
    if (value === null) return '-';
    const color = value >= 80 ? 'progress-green' : value >= 50 ? 'progress-yellow' : 'progress-red';
    return (
      <div className="coverage-cell">
        <div className="coverage-bar"><div className={`coverage-fill ${color}`} style={{ width: `${value}%` }} /></div>
        <span>{value.toFixed(0)}%</span>
      </div>
    );
  };
  const getLighthouseBadge = (score: number | null) => {
    if (score === null) return '-';
    const color = score >= 90 ? 'badge-green' : score >= 70 ? 'badge-yellow' : 'badge-red';
    return <span className={`badge ${color}`}>{score}</span>;
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ComponentStatus) },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className="pill pill-gray">{v as string}</span> },
    { key: 'unit_coverage', header: 'Unit', render: (v) => getCoverageCell(v as number | null) },
    { key: 'integration_coverage', header: 'Integration', render: (v) => getCoverageCell(v as number | null) },
    { key: 'e2e_coverage', header: 'E2E', render: (v) => getCoverageCell(v as number | null) },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => getLighthouseBadge(v as number | null) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id || ''} onChange={e => { setPage(1); setFilters({ ...filters, wave_id: e.target.value || undefined }); }}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => { setPage(1); setFilters({ ...filters, status: e.target.value as ComponentStatus || undefined }); }}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search components..." onChange={e => handleSearch(e.target.value)} />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading components...</div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : (
          <>
            <DataTable<ComponentResponse>
              data={components}
              columns={columns}
              keyField="id"
              onEdit={setEditComponent}
              onDelete={handleDelete}
            />
            {totalPages > 1 && (
              <div style={{ padding: 16, display: 'flex', justifyContent: 'center', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span style={{ padding: '6px 12px' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && <CreateComponentModal waves={waves} onClose={() => setShowCreateModal(false)} onCreated={(c) => { setComponents([c, ...components]); setToast('Component created'); setShowCreateModal(false); }} />}
      {editComponent && <EditComponentModal component={editComponent} onClose={() => setEditComponent(null)} onUpdated={(c) => { setComponents(components.map(x => x.id === c.id ? c : x)); setToast('Component updated'); setEditComponent(null); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function CreateComponentModal({ waves, onClose, onCreated }: { waves: WaveResponse[]; onClose: () => void; onCreated: (c: ComponentResponse) => void }) {
  const [form, setForm] = useState<ComponentCreate>({ name: '', wave_id: waves[0]?.id || '', angular_path: '', complexity: 'simple', has_state_management: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_component(form);
      onCreated(created);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Create Component</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{error}</p>}
            <div className="form-group">
              <label className="form-label">Name <span>*</span></label>
              <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Wave <span>*</span></label>
              <select className="form-select" required value={form.wave_id} onChange={e => setForm({ ...form, wave_id: e.target.value })}>
                {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Angular Path <span>*</span></label>
              <input className="form-input" required value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || 'simple'} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">&nbsp;</label>
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.has_state_management || false} onChange={e => setForm({ ...form, has_state_management: e.target.checked })} />
                  Has State Management
                </label>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditComponentModal({ component, onClose, onUpdated }: { component: ComponentResponse; onClose: () => void; onUpdated: (c: ComponentResponse) => void }) {
  const [form, setForm] = useState<ComponentUpdate>({ name: component.name, react_path: component.react_path || '', status: component.status, complexity: component.complexity, has_state_management: component.has_state_management, unit_coverage: component.unit_coverage ?? undefined, integration_coverage: component.integration_coverage ?? undefined, e2e_coverage: component.e2e_coverage ?? undefined, lighthouse_score: component.lighthouse_score ?? undefined, notes: component.notes || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_component(component.id, form);
      onUpdated(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Component</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{error}</p>}
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input type="checkbox" checked={form.has_state_management || false} onChange={e => setForm({ ...form, has_state_management: e.target.checked })} />
                Has State Management
              </label>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Unit Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.unit_coverage ?? ''} onChange={e => setForm({ ...form, unit_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Integration Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.integration_coverage ?? ''} onChange={e => setForm({ ...form, integration_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">E2E Coverage %</label>
                <input className="form-input" type="number" min={0} max={100} value={form.e2e_coverage ?? ''} onChange={e => setForm({ ...form, e2e_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input className="form-input" type="number" min={0} max={100} value={form.lighthouse_score ?? ''} onChange={e => setForm({ ...form, lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}