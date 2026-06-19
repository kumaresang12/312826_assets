import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application, list_waves } from '../api-client';
import type { Application, ApplicationCreate, ApplicationUpdate, ApplicationListParams, Wave, MigrationPattern, ApplicationStatus, Criticality } from '../types';
import { MIGRATION_PATTERN_OPTIONS, APPLICATION_STATUS_OPTIONS, CRITICALITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<ApplicationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', failed: 'pill-red', rollback: 'pill-orange' };
const criticalityColors: Record<Criticality, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
const patternColors: Record<MigrationPattern, string> = { rehost: 'pill-blue', replatform: 'pill-purple', refactor: 'pill-teal' };
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<Application[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '', migration_pattern: undefined, status: undefined, criticality: undefined,
    wave_id: searchParams.get('wave_id') || undefined, page: 1, page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [createForm, setCreateForm] = useState<ApplicationCreate>({
    name: '', description: '', migration_pattern: 'rehost', criticality: 'medium',
    current_infrastructure: '', target_infrastructure: '', estimated_downtime_minutes: 0, dependencies: null, wave_id: null,
  });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [appRes, waveRes] = await Promise.all([list_applications(filters), list_waves()]);
      setApplications(appRes.items);
      setTotal(appRes.total);
      setTotalPages(appRes.total_pages);
      setWaves(waveRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_application(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', migration_pattern: 'rehost', criticality: 'medium', current_infrastructure: '', target_infrastructure: '', estimated_downtime_minutes: 0, dependencies: null, wave_id: null });
      setToast('Application created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingApp) return;
    try {
      await update_application(editingApp.id, editForm);
      setEditingApp(null);
      setToast('Application updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try { await delete_application(id); setToast('Application deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (app: Application, newStatus: ApplicationStatus) => {
    try {
      await update_application(app.id, { status: newStatus });
      setStatusDropdown(null);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<Application>[] = [
    { key: 'app_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'migration_pattern', header: 'Pattern', render: (v) => <span className={`pill ${patternColors[v as MigrationPattern]}`}>{v}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <button className={`pill ${statusColors[v as ApplicationStatus]}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{v}</button>
        {statusDropdown === row.id && (
          <div className="status-menu">
            {APPLICATION_STATUS_OPTIONS.map(s => <button key={s} className="status-option" onClick={() => handleStatusChange(row, s)}>{s}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'criticality', header: 'Criticality', render: (v) => <span className={`pill ${criticalityColors[v as Criticality]}`}>{v}</span> },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '-' },
    { key: 'estimated_downtime_minutes', header: 'Est. Downtime', render: (v) => `${v} min` },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Pattern</label>
          <select className="filter-select" value={filters.migration_pattern || ''} onChange={e => setFilters(f => ({ ...f, migration_pattern: e.target.value as MigrationPattern || undefined, page: 1 }))}>
            <option value="">All</option>
            {MIGRATION_PATTERN_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApplicationStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Criticality</label>
          <select className="filter-select" value={filters.criticality || ''} onChange={e => setFilters(f => ({ ...f, criticality: e.target.value as Criticality || undefined, page: 1 }))}>
            <option value="">All</option>
            {CRITICALITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id || ''} onChange={e => setFilters(f => ({ ...f, wave_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <>
          <DataTable data={applications} columns={columns} onRowClick={app => navigate(`/applications/${app.id}`)} actions={app => (
            <div className="actions">
              <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${app.id}`)}>View</button>
              <button className="icon-btn" onClick={() => { setEditingApp(app); setEditForm({ ...app }); }}>✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(app.id)}>🗑️</button>
            </div>
          )} />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Application</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Migration Pattern</label><select className="form-select" value={createForm.migration_pattern} onChange={e => setCreateForm(f => ({ ...f, migration_pattern: e.target.value as MigrationPattern }))}>{MIGRATION_PATTERN_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Criticality</label><select className="form-select" value={createForm.criticality} onChange={e => setCreateForm(f => ({ ...f, criticality: e.target.value as Criticality }))}>{CRITICALITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Current Infrastructure</label><input className="form-input" value={createForm.current_infrastructure} onChange={e => setCreateForm(f => ({ ...f, current_infrastructure: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Target Infrastructure</label><input className="form-input" value={createForm.target_infrastructure} onChange={e => setCreateForm(f => ({ ...f, target_infrastructure: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Est. Downtime (min)</label><input className="form-input" type="number" value={createForm.estimated_downtime_minutes || 0} onChange={e => setCreateForm(f => ({ ...f, estimated_downtime_minutes: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Dependencies</label><textarea className="form-textarea" value={createForm.dependencies || ''} onChange={e => setCreateForm(f => ({ ...f, dependencies: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={createForm.wave_id || ''} onChange={e => setCreateForm(f => ({ ...f, wave_id: e.target.value || null }))}><option value="">No Wave</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editingApp && (
        <div className="modal-overlay" onClick={() => setEditingApp(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Application</h2><button className="modal-close" onClick={() => setEditingApp(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Migration Pattern</label><select className="form-select" value={editForm.migration_pattern || ''} onChange={e => setEditForm(f => ({ ...f, migration_pattern: e.target.value as MigrationPattern }))}>{MIGRATION_PATTERN_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>{APPLICATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Criticality</label><select className="form-select" value={editForm.criticality || ''} onChange={e => setEditForm(f => ({ ...f, criticality: e.target.value as Criticality }))}>{CRITICALITY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Current Infrastructure</label><input className="form-input" value={editForm.current_infrastructure || ''} onChange={e => setEditForm(f => ({ ...f, current_infrastructure: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Target Infrastructure</label><input className="form-input" value={editForm.target_infrastructure || ''} onChange={e => setEditForm(f => ({ ...f, target_infrastructure: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Est. Downtime (min)</label><input className="form-input" type="number" value={editForm.estimated_downtime_minutes || 0} onChange={e => setEditForm(f => ({ ...f, estimated_downtime_minutes: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Actual Downtime (min)</label><input className="form-input" type="number" value={editForm.actual_downtime_minutes || ''} onChange={e => setEditForm(f => ({ ...f, actual_downtime_minutes: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Dependencies</label><textarea className="form-textarea" value={editForm.dependencies || ''} onChange={e => setEditForm(f => ({ ...f, dependencies: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={editForm.wave_id || ''} onChange={e => setEditForm(f => ({ ...f, wave_id: e.target.value || null }))}><option value="">No Wave</option>{waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingApp(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}