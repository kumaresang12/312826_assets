import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application, create_deployment, list_waves } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse, DeploymentCreate } from '../types';
import { APPLICATION_STATUS_OPTIONS, DATABASE_TYPE_OPTIONS, COMPLEXITY_OPTIONS, DEPLOYMENT_STRATEGY_OPTIONS } from '../types';

function getStatusPill(status: string): string {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', failed: 'pill-red', rollback: 'pill-orange' };
  return map[status] || 'pill-gray';
}
function getComplexityPill(c: string): string {
  const map: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', very_high: 'pill-red' };
  return map[c] || 'pill-gray';
}
function getDbBadge(db: string): string {
  return `badge-${db}`;
}

export default function ApplicationsPage() {
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({ status: (searchParams.get('status') as ApplicationListParams['status']) || '', search: '', wave_id: '', database_type: '' });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [deployApp, setDeployApp] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ code: '', name: '', database_type: 'postgresql', data_size_gb: 0, complexity: 'medium', deployment_strategy: 'rolling', zero_downtime_required: false, dependencies: [] });
  const [deployForm, setDeployForm] = useState<DeploymentCreate>({ application_id: '', deployment_type: 'rolling', notes: '' });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const [appRes, waveRes] = await Promise.all([list_applications({ ...params, page, page_size: 20 }), list_waves({ page_size: 100 })]);
      setApplications(appRes.items);
      setTotal(appRes.total);
      setTotalPages(appRes.total_pages);
      setWaves(waveRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: val })); setPage(1); }, 300));
  };

  const handleCreate = async () => {
    try {
      await create_application(form);
      setShowModal(false);
      setForm({ code: '', name: '', database_type: 'postgresql', data_size_gb: 0, complexity: 'medium', deployment_strategy: 'rolling', zero_downtime_required: false, dependencies: [] });
      loadData(filters);
      setToast('Application created');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    const update: ApplicationUpdate = { name: form.name, description: form.description, database_type: form.database_type, data_size_gb: form.data_size_gb, complexity: form.complexity, wave_id: form.wave_id, deployment_strategy: form.deployment_strategy, zero_downtime_required: form.zero_downtime_required };
    try {
      await update_application(editItem.id, update);
      setEditItem(null);
      setShowModal(false);
      loadData(filters);
      setToast('Application updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm(`Delete application "${app.name}"?`)) return;
    try { await delete_application(app.id); loadData(filters); setToast('Application deleted'); }
    catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (app: ApplicationResponse) => {
    setEditItem(app);
    setForm({ code: app.code, name: app.name, description: app.description || '', database_type: app.database_type, data_size_gb: app.data_size_gb, complexity: app.complexity, wave_id: app.wave_id, deployment_strategy: app.deployment_strategy, zero_downtime_required: app.zero_downtime_required, dependencies: app.dependencies });
    setShowModal(true);
  };

  const openDeploy = (app: ApplicationResponse) => {
    setDeployApp(app);
    setDeployForm({ application_id: app.id, deployment_type: app.deployment_strategy, notes: '' });
    setShowDeployModal(true);
  };

  const handleDeploy = async () => {
    try {
      const dep = await create_deployment(deployForm);
      setShowDeployModal(false);
      setToast('Deployment started');
      navigate(`/deployments/${dep.id}`);
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'database_type', header: 'Database', render: v => <span className={`badge ${getDbBadge(v as string)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'data_size_gb', header: 'Size (GB)', render: v => (v as number).toFixed(2) },
    { key: 'wave_name', header: 'Wave', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as string)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity', render: v => <span className={`pill ${getComplexityPill(v as string)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'id' as keyof ApplicationResponse, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); openDeploy(row); }}>Deploy</button>
        <button className="icon-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ code: '', name: '', database_type: 'postgresql', data_size_gb: 0, complexity: 'medium', deployment_strategy: 'rolling', zero_downtime_required: false, dependencies: [] }); setShowModal(true); }}>+ Add Application</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input className="filter-input" type="text" placeholder="Search by name or code" onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Wave</label>
            <select className="filter-select" value={filters.wave_id || ''} onChange={e => { setFilters(f => ({ ...f, wave_id: e.target.value })); setPage(1); }}>
              <option value="">All Waves</option>
              {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as ApplicationListParams['status'] })); setPage(1); }}>
              <option value="">All Statuses</option>
              {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Database</label>
            <select className="filter-select" value={filters.database_type || ''} onChange={e => { setFilters(f => ({ ...f, database_type: e.target.value as ApplicationListParams['database_type'] })); setPage(1); }}>
              <option value="">All Databases</option>
              {DATABASE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={applications} columns={columns} keyField="id" onRowClick={row => navigate(`/applications/${row.id}`)} />}
        <div className="pagination">
          <span className="pagination-info">Showing {applications.length} of {total}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Create'} Application</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Code</label><input className="form-input" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} disabled={!!editItem} /></div>
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Database Type</label><select className="form-select" value={form.database_type} onChange={e => setForm(f => ({ ...f, database_type: e.target.value as typeof form.database_type }))}>{DATABASE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Data Size (GB)</label><input className="form-input" type="number" min="0" step="0.01" value={form.data_size_gb} onChange={e => setForm(f => ({ ...f, data_size_gb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as typeof form.complexity }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave_id || ''} onChange={e => setForm(f => ({ ...f, wave_id: e.target.value || null }))}><option value="">No Wave</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Deployment Strategy</label><select className="form-select" value={form.deployment_strategy} onChange={e => setForm(f => ({ ...f, deployment_strategy: e.target.value as typeof form.deployment_strategy }))}>{DEPLOYMENT_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.zero_downtime_required} onChange={e => setForm(f => ({ ...f, zero_downtime_required: e.target.checked }))} />Zero Downtime Required</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showDeployModal && deployApp && (
        <div className="modal-overlay" onClick={() => setShowDeployModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Deploy {deployApp.name}</h3><button className="modal-close" onClick={() => setShowDeployModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Deployment Type</label><select className="form-select" value={deployForm.deployment_type} onChange={e => setDeployForm(f => ({ ...f, deployment_type: e.target.value as typeof deployForm.deployment_type }))}>{DEPLOYMENT_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={deployForm.notes || ''} onChange={e => setDeployForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDeployModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleDeploy}>Start Deployment</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}