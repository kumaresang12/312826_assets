import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, list_waves, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, WaveResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    wave_id: undefined,
    search: ''
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [createForm, setCreateForm] = useState<ApplicationCreate>({
    name: '', wave_id: '', description: '', repository_url: '', target_bundle_size_kb: 200, target_lighthouse_score: 90
  });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadApps();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadWaves = async () => {
    try {
      const data = await list_waves({ page_size: 100 });
      setWaves(data.items);
    } catch (e) {
      console.error('Failed to load waves', e);
    }
  };
  const loadApps = async () => {
    setLoading(true);
    try {
      const data = await list_applications(filters);
      setApps(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value });
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', wave_id: '', description: '', repository_url: '', target_bundle_size_kb: 200, target_lighthouse_score: 90 });
      setToast('Application created successfully');
      loadApps();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingApp) return;
    setSubmitting(true);
    try {
      await update_application(editingApp.id, editForm);
      setShowEditModal(false);
      setEditingApp(null);
      setToast('Application updated successfully');
      loadApps();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm(`Delete application "${app.name}"?`)) return;
    try {
      await delete_application(app.id);
      setToast('Application deleted');
      loadApps();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (app: ApplicationResponse) => {
    setEditingApp(app);
    setEditForm({
      name: app.name, description: app.description, wave_id: app.wave_id, repository_url: app.repository_url,
      status: app.status, test_coverage: app.test_coverage, lighthouse_score: app.lighthouse_score,
      bundle_size_kb: app.bundle_size_kb, rollout_percent: app.rollout_percent,
      target_bundle_size_kb: app.target_bundle_size_kb, target_lighthouse_score: app.target_lighthouse_score
    });
    setShowEditModal(true);
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = {
      pending: 'pill-gray', migrating: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', rolled_back: 'pill-red'
    };
    return colors[status];
  };
  const getScoreClass = (score: number) => {
    if (score < 60) return 'red';
    if (score < 80) return 'yellow';
    return 'green';
  };
  const getProgressClass = (percent: number) => {
    if (percent < 33) return 'low';
    if (percent < 66) return 'medium';
    return 'high';
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_name', header: 'Wave' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as ApplicationStatus)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'test_coverage', header: 'Coverage', render: (v) => (
      <span className="score-indicator">
        <span className={`score-dot ${getScoreClass(v as number)}`}></span>
        {(v as number)?.toFixed(1) || 0}%
      </span>
    )},
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => (
      <span className="score-indicator">
        <span className={`score-dot ${getScoreClass(v as number)}`}></span>
        {v || 0}
      </span>
    )},
    { key: 'bundle_size_kb', header: 'Bundle (KB)' },
    { key: 'rollout_percent', header: 'Rollout', render: (v) => (
      <div style={{ minWidth: 80 }}>
        <div className="progress-bar"><div className={`progress-fill ${getProgressClass(v as number)}`} style={{ width: `${v}%` }}></div></div>
        <span style={{ fontSize: '0.75rem' }}>{v}%</span>
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${row.id}`)}>View</button>
        <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  if (loading && apps.length === 0) return <div className="loading">Loading applications...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="filter-select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApplicationStatus || undefined })}>
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search apps..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
      </div>
      <div className="card">
        {apps.length === 0 ? (
          <div className="empty-state">
            <p>No applications found</p>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Add First Application</button>
          </div>
        ) : (
          <DataTable data={apps} columns={columns} />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Application</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={createForm.wave_id} onChange={e => setCreateForm({ ...createForm, wave_id: e.target.value })}>
                  <option value="">Select a wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={createForm.repository_url || ''} onChange={e => setCreateForm({ ...createForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Bundle Size (KB)</label>
                <input type="number" className="form-input" value={createForm.target_bundle_size_kb || 200} onChange={e => setCreateForm({ ...createForm, target_bundle_size_kb: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Lighthouse Score</label>
                <input type="number" className="form-input" min={0} max={100} value={createForm.target_lighthouse_score || 90} onChange={e => setCreateForm({ ...createForm, target_lighthouse_score: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name || !createForm.wave_id}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingApp && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave_id || ''} onChange={e => setEditForm({ ...editForm, wave_id: e.target.value })}>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editForm.repository_url || ''} onChange={e => setEditForm({ ...editForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.test_coverage ?? ''} onChange={e => setEditForm({ ...editForm, test_coverage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.lighthouse_score ?? ''} onChange={e => setEditForm({ ...editForm, lighthouse_score: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB)</label>
                <input type="number" className="form-input" min={0} value={editForm.bundle_size_kb ?? ''} onChange={e => setEditForm({ ...editForm, bundle_size_kb: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.rollout_percent ?? ''} onChange={e => setEditForm({ ...editForm, rollout_percent: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}