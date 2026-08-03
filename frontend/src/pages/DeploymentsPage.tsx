import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_deployments, create_deployment, update_deployment, delete_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, DeploymentStatus, Environment } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
export default function DeploymentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DeploymentListParams>({
    search: '',
    status: (searchParams.get('status') as DeploymentStatus) || undefined,
    environment: undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDeployment, setSelectedDeployment] = useState<DeploymentResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<DeploymentCreate>({
    version: '',
    environment: 'development',
    scheduled_at: '',
    description: '',
    traffic_percentage: 10,
    feature_flags: ''
  });
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const loadDeployments = async (params: DeploymentListParams) => {
    try {
      setLoading(true);
      const data = await list_deployments(params);
      setDeployments(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadDeployments(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      setSubmitting(true);
      await create_deployment(createForm);
      showToast('Deployment created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ version: '', environment: 'development', scheduled_at: '', description: '', traffic_percentage: 10, feature_flags: '' });
      loadDeployments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedDeployment) return;
    try {
      setSubmitting(true);
      await update_deployment(selectedDeployment.id, editForm);
      showToast('Deployment updated successfully', 'success');
      setShowEditModal(false);
      setSelectedDeployment(null);
      loadDeployments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this deployment?')) return;
    try {
      await delete_deployment(id);
      showToast('Deployment deleted successfully', 'success');
      loadDeployments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (deployment: DeploymentResponse, newStatus: DeploymentStatus) => {
    try {
      await update_deployment(deployment.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadDeployments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (d: DeploymentResponse) => {
    setSelectedDeployment(d);
    setEditForm({
      description: d.description || '',
      status: d.status,
      traffic_percentage: d.traffic_percentage,
      feature_flags: d.feature_flags || ''
    });
    setShowEditModal(true);
  };
  const getStatusClass = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', rolled_back: 'pill-orange', failed: 'pill-red' };
    return map[status] || 'pill-gray';
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Deployments</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Deployment</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search version or description..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as DeploymentStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.environment || ''} onChange={e => setFilters(f => ({ ...f, environment: (e.target.value as Environment) || undefined, page: 1 }))}>
          <option value="">All Environments</option>
          {ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <button className="icon-btn" onClick={() => loadDeployments(filters)} title="Refresh">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
        </button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : deployments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No deployments found</div>
            <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setShowCreateModal(true)}>Create Deployment</button>
          </div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Deployment #</th>
                  <th>Version</th>
                  <th>Environment</th>
                  <th>Status</th>
                  <th>Traffic</th>
                  <th>Scheduled</th>
                  <th>Completed</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map(d => (
                  <tr key={d.id}>
                    <td>{d.deployment_number}</td>
                    <td><strong>{d.version}</strong></td>
                    <td><span className="pill pill-gray">{d.environment}</span></td>
                    <td>
                      <StatusDropdown status={d.status} onChange={s => handleStatusChange(d, s)} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar"><div className="progress-fill" style={{ width: `${d.traffic_percentage}%` }}></div></div>
                        <span style={{ fontSize: 13 }}>{d.traffic_percentage}%</span>
                      </div>
                    </td>
                    <td>{formatDate(d.scheduled_at)}</td>
                    <td>{formatDate(d.completed_at)}</td>
                    <td>
                      <div className="actions">
                        <button className="icon-btn" onClick={() => navigate(`/deployments/${d.id}`)} title="View">
                          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        </button>
                        <button className="icon-btn" onClick={() => openEditModal(d)} title="Edit">
                          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <button className="icon-btn danger" onClick={() => handleDelete(d.id)} title="Delete">
                          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <div className="pagination-info">Showing {deployments.length} of {total} deployments</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span style={{ padding: '0 12px', fontSize: 14 }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Deployment</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Version</label>
                <input type="text" className="form-input" value={createForm.version} onChange={e => setCreateForm(f => ({ ...f, version: e.target.value }))} placeholder="e.g. v2.0.1" />
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select className="form-input" value={createForm.environment} onChange={e => setCreateForm(f => ({ ...f, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Scheduled At</label>
                <input type="datetime-local" className="form-input" value={createForm.scheduled_at ? createForm.scheduled_at.slice(0, 16) : ''} onChange={e => setCreateForm(f => ({ ...f, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : '' }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} placeholder="Deployment description..." />
              </div>
              <div className="form-group">
                <label className="form-label">Traffic Percentage</label>
                <input type="number" className="form-input" min="0" max="100" value={createForm.traffic_percentage} onChange={e => setCreateForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Feature Flags</label>
                <input type="text" className="form-input" value={createForm.feature_flags} onChange={e => setCreateForm(f => ({ ...f, feature_flags: e.target.value }))} placeholder="e.g. flag1,flag2" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.version || !createForm.scheduled_at}>
                {submitting ? 'Creating...' : 'Create Deployment'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedDeployment && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Deployment</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DeploymentStatus }))}>
                  {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Traffic Percentage</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.traffic_percentage || 0} onChange={e => setEditForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Feature Flags</label>
                <input type="text" className="form-input" value={editForm.feature_flags || ''} onChange={e => setEditForm(f => ({ ...f, feature_flags: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function StatusDropdown({ status, onChange }: { status: DeploymentStatus; onChange: (s: DeploymentStatus) => void }) {
  const [open, setOpen] = useState(false);
  const getStatusClass = (s: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', rolled_back: 'pill-orange', failed: 'pill-red' };
    return map[s] || 'pill-gray';
  };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <span className={`pill ${getStatusClass(status)}`} onClick={() => setOpen(!open)}>{status.replace('_', ' ')}</span>
      {open && (
        <div className="inline-dropdown">
          {DEPLOYMENT_STATUS_OPTIONS.map(s => (
            <div key={s} className="inline-dropdown-item" onClick={() => { onChange(s); setOpen(false); }}>{s.replace('_', ' ')}</div>
          ))}
        </div>
      )}
    </div>
  );
}