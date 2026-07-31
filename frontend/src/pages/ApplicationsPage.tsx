import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as ApplicationStatus | null;
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    status: initialStatus || undefined,
    wave: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [formData, setFormData] = useState<ApplicationCreate>({ name: '', wave: 1 });
  const [editData, setEditData] = useState<ApplicationUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setApplications(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    try {
      await create_application(formData);
      setShowModal(false);
      setFormData({ name: '', wave: 1 });
      setToast('Application created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingApp) return;
    try {
      await update_application(editingApp.id, editData);
      setEditingApp(null);
      setToast('Application updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(app.id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (app: ApplicationResponse) => {
    setEditingApp(app);
    setEditData({
      name: app.name,
      description: app.description || '',
      wave: app.wave,
      status: app.status,
      tech_lead: app.tech_lead || '',
      progress_percent: app.progress_percent,
      target_bundle_size_kb: app.target_bundle_size_kb || undefined,
      target_lighthouse_score: app.target_lighthouse_score || undefined,
      current_bundle_size_kb: app.current_bundle_size_kb || undefined,
      current_lighthouse_score: app.current_lighthouse_score || undefined,
      rollout_percentage: app.rollout_percentage,
    });
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = {
      not_started: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-orange',
      deployed: 'pill-purple',
      completed: 'pill-green',
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => `Wave ${v}` },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApplicationStatus) },
    { key: 'tech_lead', header: 'Tech Lead', render: (v) => v || '-' },
    {
      key: 'progress_percent',
      header: 'Progress',
      render: (v) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: '80px' }}>
            <div className="progress-fill" style={{ width: `${v}%` }} />
          </div>
          <span>{v}%</span>
        </div>
      ),
    },
    {
      key: 'rollout_percentage',
      header: 'Rollout',
      render: (v) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: '60px' }}>
            <div className="progress-fill success" style={{ width: `${v}%` }} />
          </div>
          <span>{v}%</span>
        </div>
      ),
    },
    { key: 'current_lighthouse_score', header: 'Lighthouse', render: (v) => (v !== null ? v : '-') },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search applications..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ApplicationStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.wave || ''}
          onChange={(e) => setFilters((f) => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
        >
          <option value="">All Waves</option>
          {[1, 2, 3, 4, 5].map((w) => (
            <option key={w} value={w}>Wave {w}</option>
          ))}
        </select>
      </div>
      {error && <div className="toast error">{error}</div>}
      <div className="card">
        <DataTable<ApplicationResponse>
          data={applications}
          columns={columns}
          loading={loading}
          emptyMessage="No applications found"
          onView={(app) => navigate(`/applications/${app.id}`)}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Application</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={formData.wave} onChange={(e) => setFormData({ ...formData, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <option key={w} value={w}>Wave {w}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input className="form-input" value={formData.tech_lead || ''} onChange={(e) => setFormData({ ...formData, tech_lead: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Bundle Size (KB)</label>
                <input type="number" className="form-input" value={formData.target_bundle_size_kb || ''} onChange={(e) => setFormData({ ...formData, target_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Lighthouse Score</label>
                <input type="number" min="0" max="100" className="form-input" value={formData.target_lighthouse_score || ''} onChange={(e) => setFormData({ ...formData, target_lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!formData.name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editingApp && (
        <div className="modal-overlay" onClick={() => setEditingApp(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setEditingApp(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editData.name || ''} onChange={(e) => setEditData({ ...editData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={editData.wave} onChange={(e) => setEditData({ ...editData, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <option key={w} value={w}>Wave {w}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editData.status} onChange={(e) => setEditData({ ...editData, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input className="form-input" value={editData.tech_lead || ''} onChange={(e) => setEditData({ ...editData, tech_lead: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Progress (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.progress_percent ?? 0} onChange={(e) => setEditData({ ...editData, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Bundle Size (KB)</label>
                <input type="number" className="form-input" value={editData.target_bundle_size_kb || ''} onChange={(e) => setEditData({ ...editData, target_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Lighthouse Score</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.target_lighthouse_score || ''} onChange={(e) => setEditData({ ...editData, target_lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Current Bundle Size (KB)</label>
                <input type="number" className="form-input" value={editData.current_bundle_size_kb || ''} onChange={(e) => setEditData({ ...editData, current_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Current Lighthouse Score</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.current_lighthouse_score || ''} onChange={(e) => setEditData({ ...editData, current_lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Rollout (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.rollout_percentage ?? 0} onChange={(e) => setEditData({ ...editData, rollout_percentage: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingApp(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}