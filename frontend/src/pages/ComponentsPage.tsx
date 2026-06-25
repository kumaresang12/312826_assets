import { useState, useEffect } from 'react';
import { list_components, list_applications, create_component, update_component, delete_component } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MIGRATION_STATUS_OPTIONS, MIGRATION_PATTERN_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ApplicationResponse, MigrationStatus, MigrationPattern, Complexity } from '../types';
export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const [compRes, appRes] = await Promise.all([list_components(params), list_applications({ page_size: 100 })]);
      setComponents(compRes.items);
      setTotal(compRes.total);
      setApplications(appRes.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => { if (debounce) clearTimeout(debounce); const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300); setDebounce(t); };
  const handleDelete = async (comp: ComponentResponse) => { if (!window.confirm(`Delete "${comp.name}"?`)) return; try { await delete_component(comp.id); setComponents(c => c.filter(x => x.id !== comp.id)); setToast('Component deleted'); } catch (e) { setToast((e as Error).message); } };
  const handleStatusChange = async (comp: ComponentResponse, newStatus: MigrationStatus) => { try { const updated = await update_component(comp.id, { migration_status: newStatus }); setComponents(c => c.map(x => x.id === comp.id ? updated : x)); } catch (e) { setToast((e as Error).message); } };
  const getStatusClass = (s: MigrationStatus) => { const map: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' }; return map[s]; };
  const getComplexityClass = (c: Complexity) => { const map: Record<Complexity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' }; return map[c]; };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'application_name', header: 'Application' },
    { key: 'migration_pattern', header: 'Pattern', render: v => <span className="pill pill-purple">{String(v).replace('_', ' ')}</span> },
    { key: 'migration_status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value as MigrationStatus)}>
        {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'complexity', header: 'Complexity', render: v => <span className={`pill ${getComplexityClass(v as Complexity)}`}>{String(v)}</span> },
    { key: 'latest_coverage_percent', header: 'Coverage', render: v => v !== null ? <span className={Number(v) >= 85 ? 'coverage-good' : 'coverage-bad'}>{Number(v).toFixed(1)}%</span> : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setShowModal(true); }}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id ?? ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.migration_status ?? ''} onChange={e => setFilters(f => ({ ...f, migration_status: e.target.value || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.pattern ?? ''} onChange={e => setFilters(f => ({ ...f, pattern: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patterns</option>
          {MIGRATION_PATTERN_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={components} columns={columns} keyField="id" loading={loading} onEdit={row => { setEditItem(row); setShowModal(true); }} onDelete={handleDelete} emptyMessage="No components found." />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {components.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && <ComponentModal item={editItem} applications={applications} onClose={() => setShowModal(false)} onSaved={comp => { if (editItem) setComponents(c => c.map(x => x.id === comp.id ? comp : x)); else setComponents(c => [comp, ...c]); setShowModal(false); setToast(editItem ? 'Component updated' : 'Component created'); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function ComponentModal({ item, applications, onClose, onSaved }: { item: ComponentResponse | null; applications: ApplicationResponse[]; onClose: () => void; onSaved: (c: ComponentResponse) => void }) {
  const isEdit = !!item;
  const [form, setForm] = useState<ComponentCreate & ComponentUpdate>(item ? { application_id: item.application_id, name: item.name, angular_path: item.angular_path || '', vue_path: item.vue_path || '', migration_pattern: item.migration_pattern, migration_status: item.migration_status, complexity: item.complexity, notes: item.notes || '' } : { application_id: applications[0]?.id || '', name: '', angular_path: '', vue_path: '', migration_pattern: 'direct_port', complexity: 'medium', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setSaving(true); try { const result = isEdit ? await update_component(item!.id, form) : await create_component(form as ComponentCreate); onSaved(result); } catch (e) { setError((e as Error).message); setSaving(false); } };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">{isEdit ? 'Edit Component' : 'New Component'}</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
            <div className="form-group"><label className="form-label required">Application</label><select className="form-select" required value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))} disabled={isEdit}>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Name</label><input className="form-input" required value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Angular Path</label><input className="form-input" value={form.angular_path || ''} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Vue Path</label><input className="form-input" value={form.vue_path || ''} onChange={e => setForm(f => ({ ...f, vue_path: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label required">Migration Pattern</label><select className="form-select" required value={form.migration_pattern} onChange={e => setForm(f => ({ ...f, migration_pattern: e.target.value as MigrationPattern }))}>{MIGRATION_PATTERN_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}</select></div>
            {isEdit && <div className="form-group"><label className="form-label required">Migration Status</label><select className="form-select" required value={form.migration_status} onChange={e => setForm(f => ({ ...f, migration_status: e.target.value as MigrationStatus }))}>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>}
            <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
        </form>
      </div>
    </div>
  );
}