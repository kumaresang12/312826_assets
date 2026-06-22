import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, list_waves, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, COMPLEXITY_OPTIONS, DATABASE_TYPE_OPTIONS, DEPLOYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: searchParams.get('status') as ApplicationListParams['status'] || undefined
  });
  const [form, setForm] = useState<ApplicationCreate>({
    app_code: '', name: '', database_type: 'postgresql', data_volume_gb: 0, complexity: 'medium'
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const [appsRes, wavesRes] = await Promise.all([
        list_applications({ ...params, page }),
        list_waves({ page_size: 100 })
      ]);
      setApps(appsRes.items);
      setTotal(appsRes.total);
      setTotalPages(appsRes.total_pages);
      setWaves(wavesRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  };
  const handleCreate = async () => {
    try {
      await create_application(form);
      setModalOpen(false);
      setForm({ app_code: '', name: '', database_type: 'postgresql', data_volume_gb: 0, complexity: 'medium' });
      setToast('Application created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: ApplicationUpdate = {
        name: form.name, description: form.description, data_volume_gb: form.data_volume_gb,
        complexity: form.complexity, wave_id: form.wave_id, deployment_strategy: form.deployment_strategy,
        requires_zero_downtime: form.requires_zero_downtime, status: form.status
      };
      await update_application(editItem.id, updateData);
      setEditItem(null);
      setModalOpen(false);
      setToast('Application updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (app: ApplicationResponse, status: ApplicationResponse['status']) => {
    try {
      await update_application(app.id, { status });
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (app: ApplicationResponse) => {
    setEditItem(app);
    setForm({
      app_code: app.app_code, name: app.name, description: app.description || '',
      database_type: app.database_type, data_volume_gb: app.data_volume_gb, complexity: app.complexity,
      wave_id: app.wave_id, deployment_strategy: app.deployment_strategy,
      requires_zero_downtime: app.requires_zero_downtime, status: app.status
    });
    setModalOpen(true);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ app_code: '', name: '', database_type: 'postgresql', data_volume_gb: 0, complexity: 'medium' });
    setModalOpen(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', validated: 'pill-teal', failed: 'pill-red' };
    return colors[status] || 'pill-gray';
  };
  const getComplexityPill = (c: string) => {
    const colors: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', very_high: 'pill-red' };
    return colors[c] || 'pill-gray';
  };
  const getDbBadge = (db: string) => `badge badge-${db}`;
  const StatusPill = ({ app }: { app: ApplicationResponse }) => {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <span className={`pill ${getStatusPill(app.status)}`} onClick={() => setOpen(!open)}>
          {app.status.replace('_', ' ')}
        </span>
        {open && (
          <div className="status-dropdown">
            {APPLICATION_STATUS_OPTIONS.map(s => (
              <button key={s} onClick={() => { handleStatusChange(app, s); setOpen(false); }}>{s.replace('_', ' ')}</button>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'app_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'database_type', header: 'Database', render: (v) => <span className={getDbBadge(v as string)}>{String(v).replace('_', ' ')}</span> },
    { key: 'data_volume_gb', header: 'Data (GB)', render: (v) => Number(v).toFixed(2) },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill ${getComplexityPill(v as string)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '—' },
    { key: 'status', header: 'Status', render: (_, row) => <StatusPill app={row} /> }
  ];
  if (loading && apps.length === 0) return <div className="loading">Loading applications...</div>;
  return (
    <div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Applications ({total})</h3>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
        </div>
        <div className="filters-bar">
          <input type="text" className="filter-input" placeholder="Search by name or code..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-input" value={filters.wave_id || ''} onChange={e => { setFilters(f => ({ ...f, wave_id: e.target.value || undefined })); setPage(1); }}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
          <select className="filter-input" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as ApplicationListParams['status'] || undefined })); setPage(1); }}>
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-input" value={filters.complexity || ''} onChange={e => { setFilters(f => ({ ...f, complexity: e.target.value as ApplicationListParams['complexity'] || undefined })); setPage(1); }}>
            <option value="">All Complexities</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </select>
        </div>
        {apps.length === 0 ? (
          <div className="empty-state">
            <p>No applications found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create Application</button>
          </div>
        ) : (
          <>
            <DataTable data={apps} columns={columns} actions={(row) => (
              <div className="actions">
                <button className="action-btn" title="View" onClick={() => navigate(`/applications/${row.id}`)}>👁</button>
                <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑</button>
              </div>
            )} />
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editItem ? 'Edit Application' : 'New Application'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">App Code</label>
                <input className="form-input" value={form.app_code} onChange={e => setForm(f => ({ ...f, app_code: e.target.value }))} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Database Type</label>
                <select className="form-select" value={form.database_type} onChange={e => setForm(f => ({ ...f, database_type: e.target.value as ApplicationCreate['database_type'] }))} disabled={!!editItem}>
                  {DATABASE_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Data Volume (GB)</label>
                <input type="number" className="form-input" value={form.data_volume_gb} onChange={e => setForm(f => ({ ...f, data_volume_gb: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as ApplicationCreate['complexity'] }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave_id || ''} onChange={e => setForm(f => ({ ...f, wave_id: e.target.value || null }))}>
                  <option value="">No Wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Deployment Strategy</label>
                <select className="form-select" value={form.deployment_strategy || 'rolling'} onChange={e => setForm(f => ({ ...f, deployment_strategy: e.target.value as ApplicationCreate['deployment_strategy'] }))}>
                  {DEPLOYMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.requires_zero_downtime || false} onChange={e => setForm(f => ({ ...f, requires_zero_downtime: e.target.checked }))} />
                  Requires Zero Downtime
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationCreate['status'] }))}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}