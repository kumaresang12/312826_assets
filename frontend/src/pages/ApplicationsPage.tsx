import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications, list_waves, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse, ApplicationStatus, Tier, MigrationStrategy } from '../types';
import { APPLICATION_STATUS_OPTIONS, TIER_OPTIONS, MIGRATION_STRATEGY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<ApplicationListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', wave_id: '', tier: 'tier_2', migration_strategy: 'replatform', status: 'not_started' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const [appRes, waveRes] = await Promise.all([list_applications(params), list_waves()]);
      setApplications(appRes.items);
      setTotal(appRes.total);
      setWaves(waveRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300));
  };
  const openCreate = () => {
    setEditingApp(null);
    setForm({ name: '', wave_id: waves[0]?.id || '', tier: 'tier_2', migration_strategy: 'replatform', status: 'not_started' });
    setModalOpen(true);
  };
  const openEdit = (app: ApplicationResponse) => {
    setEditingApp(app);
    setForm({ name: app.name, wave_id: app.wave_id, tier: app.tier, migration_strategy: app.migration_strategy, owner: app.owner || '', tech_stack: app.tech_stack || '', dependencies: app.dependencies || '', description: app.description || '', status: app.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingApp) {
        const updateData: ApplicationUpdate = { ...form };
        await update_application(editingApp.id, updateData);
        showToast('Application updated', 'success');
      } else {
        await create_application(form);
        showToast('Application created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      showToast('Application deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', validated: 'pill-purple', retired: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getTierPill = (tier: Tier) => {
    const colors: Record<Tier, string> = { tier_1: 'pill-red', tier_2: 'pill-orange', tier_3: 'pill-gray' };
    return <span className={`pill ${colors[tier]}`}>{tier.replace('_', ' ')}</span>;
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'tier', header: 'Tier', render: (v) => getTierPill(v as Tier) },
    { key: 'migration_strategy', header: 'Strategy', render: (v) => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApplicationStatus) },
    { key: 'owner', header: 'Owner', render: (v) => v || '-' },
    { key: 'task_count', header: 'Tasks' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={() => loadData(filters)} title="Refresh">🔄</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
        </div>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.wave_id || ''} onChange={(e) => setFilters((f) => ({ ...f, wave_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Waves</option>
            {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as ApplicationStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.tier || ''} onChange={(e) => setFilters((f) => ({ ...f, tier: (e.target.value as Tier) || undefined, page: 1 }))}>
            <option value="">All Tiers</option>
            {TIER_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <div className="empty-state-title">No applications found</div>
            <p>Get started by adding your first application.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={openCreate}>+ Add Application</button>
          </div>
        ) : (
          <>
            <DataTable data={applications} columns={columns} actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => navigate(`/applications/${row.id}`)} title="View">👁️</button>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {applications.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={applications.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingApp ? 'Edit Application' : 'Create Application'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={form.wave_id} onChange={(e) => setForm({ ...form, wave_id: e.target.value })}>
                  <option value="">Select wave</option>
                  {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tier <span className="required">*</span></label>
                <select className="form-select" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value as Tier })}>
                  {TIER_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Strategy</label>
                <select className="form-select" value={form.migration_strategy || 'replatform'} onChange={(e) => setForm({ ...form, migration_strategy: e.target.value as MigrationStrategy })}>
                  {MIGRATION_STRATEGY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner || ''} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Stack</label>
                <input className="form-input" value={form.tech_stack || ''} onChange={(e) => setForm({ ...form, tech_stack: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })}></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.wave_id}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}