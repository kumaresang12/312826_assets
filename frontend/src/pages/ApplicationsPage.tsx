import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MIGRATION_STRATEGY_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
import type { Application, ApplicationCreate, ApplicationUpdate, ApplicationListParams } from '../types';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    tier: searchParams.get('tier') ? Number(searchParams.get('tier')) : undefined,
    migration_strategy: (searchParams.get('migration_strategy') as ApplicationListParams['migration_strategy']) || undefined,
    status: (searchParams.get('status') as ApplicationListParams['status']) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    name: '', description: '', tier: 1, migration_strategy: 'rehost', wave: 1, data_size_gb: 0, target_service: '', owner: '', notes: null,
  });
  const [saving, setSaving] = useState(false);
  const loadApps = async (params: ApplicationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_applications(params);
      setApps(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadApps(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof ApplicationListParams, value: string) => {
    setFilters(f => ({
      ...f,
      [key]: value === '' ? undefined : (key === 'tier' || key === 'wave' ? Number(value) : value),
      page: 1,
    }));
  };
  const openCreate = () => {
    setEditingApp(null);
    setForm({ name: '', description: '', tier: 1, migration_strategy: 'rehost', wave: 1, data_size_gb: 0, target_service: '', owner: '', notes: null });
    setModalOpen(true);
  };
  const openEdit = (app: Application) => {
    setEditingApp(app);
    setForm({
      name: app.name, description: app.description, tier: app.tier, migration_strategy: app.migration_strategy,
      wave: app.wave, data_size_gb: app.data_size_gb, target_service: app.target_service, owner: app.owner, notes: app.notes,
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingApp) {
        const updated = await update_application(editingApp.id, form as ApplicationUpdate);
        setApps(a => a.map(x => x.id === updated.id ? updated : x));
        setToast('Application updated');
      } else {
        await create_application(form);
        loadApps(filters);
        setToast('Application created');
      }
      setModalOpen(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (app: Application) => {
    if (!window.confirm(`Delete "${app.name}"?`)) return;
    try {
      await delete_application(app.id);
      setApps(a => a.filter(x => x.id !== app.id));
      setToast('Application deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const statusColors: Record<string, string> = { pending: 'gray', in_progress: 'blue', migrated: 'green', validated: 'purple', failed: 'red' };
  const strategyColors: Record<string, string> = { refactor: 'purple', replatform: 'blue', rehost: 'gray' };
  const columns: Column<Application>[] = [
    { key: 'name', header: 'Name' },
    { key: 'tier', header: 'Tier', render: (v) => {
      const t = v as number;
      const cls = t === 1 ? 'tier-1' : t <= 3 ? 'tier-2' : 'tier-4';
      return <span className={`tier-badge ${cls}`}>{t}</span>;
    }},
    { key: 'migration_strategy', header: 'Strategy', render: (v) => <span className={`pill pill-${strategyColors[v as string]}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'wave', header: 'Wave' },
    { key: 'data_size_gb', header: 'Data (GB)', render: (v) => (v as number).toFixed(1) },
    { key: 'target_service', header: 'Target Service' },
    { key: 'owner', header: 'Owner' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => handleFilterChange('search', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select className="filter-select" value={filters.tier ?? ''} onChange={e => handleFilterChange('tier', e.target.value)}>
            <option value="">All</option>
            {[1,2,3,4,5].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Strategy</label>
          <select className="filter-select" value={filters.migration_strategy ?? ''} onChange={e => handleFilterChange('migration_strategy', e.target.value)}>
            <option value="">All</option>
            {MIGRATION_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status ?? ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave ?? ''} onChange={e => handleFilterChange('wave', e.target.value)}>
            <option value="">All</option>
            {[1,2,3,4,5].map(w => <option key={w} value={w}>{w}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">{error}</div> : (
          <DataTable<Application>
            data={apps}
            columns={columns}
            onView={(app) => navigate(`/applications/${app.id}`)}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
        )}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
          <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
          <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingApp ? 'Edit Application' : 'New Application'}</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Tier</label>
                  <select className="form-select" value={form.tier} onChange={e => setForm(f => ({ ...f, tier: Number(e.target.value) }))}>
                    {[1,2,3,4,5].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                    {[1,2,3,4,5].map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Migration Strategy</label>
                <select className="form-select" value={form.migration_strategy} onChange={e => setForm(f => ({ ...f, migration_strategy: e.target.value as ApplicationCreate['migration_strategy'] }))}>
                  {MIGRATION_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Data Size (GB)</label>
                <input type="number" className="form-input" value={form.data_size_gb || 0} onChange={e => setForm(f => ({ ...f, data_size_gb: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Service</label>
                <input className="form-input" value={form.target_service} onChange={e => setForm(f => ({ ...f, target_service: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Owner</label>
                <input className="form-input" value={form.owner} onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.target_service || !form.owner}>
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