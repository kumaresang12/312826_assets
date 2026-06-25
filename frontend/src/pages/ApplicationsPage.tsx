import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { APPLICATION_STATUS_OPTIONS, TIER_OPTIONS } from '../types';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, Tier } from '../types';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    tier: searchParams.get('tier') ? Number(searchParams.get('tier')) : undefined,
    status: searchParams.get('status') || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setApps(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm(`Delete "${app.name}"?`)) return;
    try {
      await delete_application(app.id);
      setApps(a => a.filter(x => x.id !== app.id));
      setToast('Application deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (app: ApplicationResponse, newStatus: ApplicationStatus) => {
    try {
      const updated = await update_application(app.id, { status: newStatus });
      setApps(a => a.map(x => x.id === app.id ? updated : x));
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusClass = (s: ApplicationStatus) => {
    const map: Record<ApplicationStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
    return map[s];
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="link" onClick={() => navigate(`/applications/${row.id}`)}>{row.name}</span> },
    { key: 'tier', header: 'Tier', render: (v) => <span className={`tier-badge tier-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value as ApplicationStatus)}>
        {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: 80 }}><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <span>{String(v)}%</span>
      </div>
    )},
    { key: 'component_count', header: 'Components' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setShowModal(true); }}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.tier ?? ''} onChange={e => setFilters(f => ({ ...f, tier: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Tiers</option>
          {TIER_OPTIONS.map(t => <option key={t} value={t}>Tier {t}</option>)}
        </select>
        <select className="filter-select" value={filters.status ?? ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={apps} columns={columns} keyField="id" loading={loading} onEdit={row => { setEditItem(row); setShowModal(true); }} onDelete={handleDelete} emptyMessage="No applications found." />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {apps.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && <ApplicationModal item={editItem} onClose={() => setShowModal(false)} onSaved={item => { if (editItem) setApps(a => a.map(x => x.id === item.id ? item : x)); else setApps(a => [item, ...a]); setShowModal(false); setToast(editItem ? 'Application updated' : 'Application created'); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function ApplicationModal({ item, onClose, onSaved }: { item: ApplicationResponse | null; onClose: () => void; onSaved: (app: ApplicationResponse) => void }) {
  const isEdit = !!item;
  const [form, setForm] = useState<ApplicationCreate & ApplicationUpdate>(item ? { name: item.name, description: item.description || '', tier: item.tier, repository_url: item.repository_url || '', status: item.status, progress_percent: item.progress_percent, target_bundle_size_kb: item.target_bundle_size_kb, target_tti_ms: item.target_tti_ms } : { name: '', description: '', tier: 1, repository_url: '', target_bundle_size_kb: 250, target_tti_ms: 1800 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = isEdit ? await update_application(item!.id, form) : await create_application(form as ApplicationCreate);
      onSaved(result);
    } catch (e) { setError((e as Error).message); setSaving(false); }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Edit Application' : 'New Application'}</h2>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" required value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Tier</label>
              <select className="form-select" required value={form.tier} onChange={e => setForm(f => ({ ...f, tier: Number(e.target.value) as Tier }))}>
                {TIER_OPTIONS.map(t => <option key={t} value={t}>Tier {t}</option>)}
              </select>
            </div>
            {isEdit && (
              <>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-select" required value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>
                    {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Progress %</label>
                  <input className="form-input" type="number" min="0" max="100" required value={form.progress_percent ?? 0} onChange={e => setForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} />
                </div>
              </>
            )}
            <div className="form-group">
              <label className="form-label">Repository URL</label>
              <input className="form-input" value={form.repository_url || ''} onChange={e => setForm(f => ({ ...f, repository_url: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Bundle Size (KB)</label>
              <input className="form-input" type="number" min="1" max="500" value={form.target_bundle_size_kb ?? 250} onChange={e => setForm(f => ({ ...f, target_bundle_size_kb: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Target TTI (ms)</label>
              <input className="form-input" type="number" min="100" max="5000" value={form.target_tti_ms ?? 1800} onChange={e => setForm(f => ({ ...f, target_tti_ms: Number(e.target.value) }))} />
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