import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application, list_waves } from '../api-client';
import type { Application, ApplicationCreate, ApplicationUpdate, ApplicationListParams, Wave, Criticality, ApplicationStatus } from '../types';
import { CRITICALITY_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getCriticalityPill(c: string) {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${map[c] || 'pill-gray'}`}>{c}</span>;
}

function getStatusPill(s: string) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', failed: 'pill-red', rolled_back: 'pill-yellow' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState<Application[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    wave_id: '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    criticality: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editApp, setEditApp] = useState<Application | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', criticality: 'medium' });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setApps(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadWaves = async () => {
    try {
      const res = await list_waves({ page_size: 100 });
      setWaves(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    loadWaves();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(form);
      setShowModal(false);
      setForm({ name: '', criticality: 'medium' });
      setToast('Application created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editApp) return;
    setSubmitting(true);
    try {
      await update_application(editApp.id, editForm);
      setEditApp(null);
      setToast('Application updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (app: Application) => {
    if (!window.confirm(`Delete "${app.name}"?`)) return;
    try {
      await delete_application(app.id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (app: Application) => {
    setEditApp(app);
    setEditForm({
      name: app.name,
      description: app.description || '',
      criticality: app.criticality,
      status: app.status,
      source_environment: app.source_environment || '',
      repository_url: app.repository_url || '',
      wave_id: app.wave_id,
      team_owner: app.team_owner || '',
      tech_stack: app.tech_stack || '',
      ecr_repository: app.ecr_repository || '',
      helm_chart_path: app.helm_chart_path || '',
    });
  };

  const columns: Column<Application>[] = [
    { key: 'name', header: 'Name' },
    { key: 'criticality', header: 'Criticality', render: (v) => getCriticalityPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '-' },
    { key: 'team_owner', header: 'Team', render: (v) => v || '-' },
    { key: 'tech_stack', header: 'Tech Stack', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Applications</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Wave</label>
          <select value={filters.wave_id || ''} onChange={e => setFilters(f => ({ ...f, wave_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ApplicationStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Criticality</label>
          <select value={filters.criticality || ''} onChange={e => setFilters(f => ({ ...f, criticality: (e.target.value as Criticality) || undefined, page: 1 }))}>
            <option value="">All Levels</option>
            {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={apps}
              columns={columns}
              onRowClick={(row) => navigate(`/applications/${row.id}`)}
              actions={(row) => (
                <>
                  <button onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                </>
              )}
            />
            {apps.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {apps.length} of {total} applications</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Application</h3>
              <button onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">Name</label>
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="required">Criticality</label>
                <select value={form.criticality} onChange={e => setForm(f => ({ ...f, criticality: e.target.value as Criticality }))}>
                  {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Wave</label>
                <select value={form.wave_id || ''} onChange={e => setForm(f => ({ ...f, wave_id: e.target.value || null }))}>
                  <option value="">None</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Team Owner</label>
                <input type="text" value={form.team_owner || ''} onChange={e => setForm(f => ({ ...f, team_owner: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Tech Stack</label>
                <input type="text" value={form.tech_stack || ''} onChange={e => setForm(f => ({ ...f, tech_stack: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Source Environment</label>
                <input type="text" value={form.source_environment || ''} onChange={e => setForm(f => ({ ...f, source_environment: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Repository URL</label>
                <input type="text" value={form.repository_url || ''} onChange={e => setForm(f => ({ ...f, repository_url: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editApp && (
        <div className="modal-overlay" onClick={() => setEditApp(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Application</h3>
              <button onClick={() => setEditApp(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input type="text" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Criticality</label>
                <select value={editForm.criticality || ''} onChange={e => setEditForm(f => ({ ...f, criticality: e.target.value as Criticality }))}>
                  {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Wave</label>
                <select value={editForm.wave_id || ''} onChange={e => setEditForm(f => ({ ...f, wave_id: e.target.value || null }))}>
                  <option value="">None</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Team Owner</label>
                <input type="text" value={editForm.team_owner || ''} onChange={e => setEditForm(f => ({ ...f, team_owner: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Tech Stack</label>
                <input type="text" value={editForm.tech_stack || ''} onChange={e => setEditForm(f => ({ ...f, tech_stack: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Source Environment</label>
                <input type="text" value={editForm.source_environment || ''} onChange={e => setEditForm(f => ({ ...f, source_environment: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Repository URL</label>
                <input type="text" value={editForm.repository_url || ''} onChange={e => setEditForm(f => ({ ...f, repository_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>ECR Repository</label>
                <input type="text" value={editForm.ecr_repository || ''} onChange={e => setEditForm(f => ({ ...f, ecr_repository: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Helm Chart Path</label>
                <input type="text" value={editForm.helm_chart_path || ''} onChange={e => setEditForm(f => ({ ...f, helm_chart_path: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditApp(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}