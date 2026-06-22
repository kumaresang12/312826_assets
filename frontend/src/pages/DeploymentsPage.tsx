import { useState, useEffect } from 'react';
import { list_deployments, list_applications, create_deployment, update_deployment, delete_deployment, rollback_deployment } from '../api-client';
import { DEPLOYMENT_STATUS_OPTIONS, DEPLOYMENT_TYPE_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
import type { DeploymentResponse, DeploymentCreate, DeploymentUpdate, ApplicationResponse, DeploymentStatus, DeploymentType, Environment, DeploymentListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DeploymentListParams>({ status: '', application_id: '', deployment_type: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingDep, setEditingDep] = useState<DeploymentResponse | null>(null);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [rollbackTarget, setRollbackTarget] = useState<DeploymentResponse | null>(null);
  const [rollbackReason, setRollbackReason] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<DeploymentCreate>({ application_id: '', deployment_type: 'blue_green', environment: 'development' });
  useEffect(() => {
    loadApplications();
  }, []);
  useEffect(() => {
    loadDeployments();
  }, [filters]);
  const loadApplications = async () => {
    try {
      const data = await list_applications({ page_size: 100 });
      setApplications(data.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const loadDeployments = async () => {
    setLoading(true);
    try {
      const params: DeploymentListParams = {};
      if (filters.status) params.status = filters.status;
      if (filters.application_id) params.application_id = filters.application_id;
      if (filters.deployment_type) params.deployment_type = filters.deployment_type;
      params.page = filters.page;
      params.page_size = filters.page_size;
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
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const formatDuration = (minutes: number | null): string => {
    if (minutes === null) return '-';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };
  const openCreate = () => {
    setEditingDep(null);
    setForm({ application_id: applications[0]?.id || '', deployment_type: 'blue_green', environment: 'development' });
    setShowModal(true);
  };
  const openEdit = (dep: DeploymentResponse) => {
    setEditingDep(dep);
    setForm({ application_id: dep.application_id, deployment_type: dep.deployment_type, environment: dep.environment, version: dep.version || '', notes: dep.notes || '' });
    setShowModal(true);
  };
  const openRollback = (dep: DeploymentResponse) => {
    setRollbackTarget(dep);
    setRollbackReason('');
    setShowRollbackModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingDep) {
        const updateData: DeploymentUpdate = { notes: form.notes };
        const updated = await update_deployment(editingDep.id, updateData);
        setDeployments(deployments.map(d => d.id === updated.id ? updated : d));
        showToast('Deployment updated successfully', 'success');
      } else {
        const created = await create_deployment(form);
        setDeployments([created, ...deployments]);
        showToast('Deployment created successfully', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRollback = async () => {
    if (!rollbackTarget) return;
    try {
      const updated = await rollback_deployment(rollbackTarget.id, rollbackReason);
      setDeployments(deployments.map(d => d.id === updated.id ? updated : d));
      showToast('Deployment rolled back successfully', 'success');
      setShowRollbackModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this deployment?')) return;
    try {
      await delete_deployment(id);
      setDeployments(deployments.filter(d => d.id !== id));
      showToast('Deployment deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<DeploymentResponse>[] = [
    { key: 'deployment_number', header: 'Number' },
    { key: 'app_code', header: 'App Code' },
    { key: 'application_name', header: 'Application' },
    { key: 'deployment_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'environment', header: 'Environment', render: (v) => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getDepStatusColor(v as DeploymentStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'duration_minutes', header: 'Duration', render: (v) => formatDuration(v as number | null) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Deployment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Application</label>
          <select className="filter-select" value={filters.application_id} onChange={e => setFilters({ ...filters, application_id: e.target.value, page: 1 })}>
            <option value="">All Applications</option>
            {applications.map(a => <option key={a.id} value={a.id}>{a.app_code} - {a.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">All Statuses</option>
            {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.deployment_type} onChange={e => setFilters({ ...filters, deployment_type: e.target.value, page: 1 })}>
            <option value="">All Types</option>
            {DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={deployments}
          columns={columns}
          keyField="id"
          loading={loading}
          emptyMessage="No deployments found. Create a new deployment to get started."
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              {(row.status === 'success' || row.status === 'failed') && (
                <button className="icon-btn" onClick={() => openRollback(row)} title="Rollback">↩️</button>
              )}
              <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const pageNum = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
            if (pageNum > totalPages) return null;
            return (
              <button key={pageNum} className={`pagination-btn ${pageNum === page ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: pageNum })}>{pageNum}</button>
            );
          })}
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDep ? 'Edit Deployment' : 'New Deployment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Application</label>
                  <select className="form-select" value={form.application_id} onChange={e => setForm({ ...form, application_id: e.target.value })} required disabled={!!editingDep}>
                    <option value="">Select Application</option>
                    {applications.map(a => <option key={a.id} value={a.id}>{a.app_code} - {a.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Deployment Type</label>
                  <select className="form-select" value={form.deployment_type} onChange={e => setForm({ ...form, deployment_type: e.target.value as DeploymentType })} required disabled={!!editingDep}>
                    {DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Environment</label>
                  <select className="form-select" value={form.environment} onChange={e => setForm({ ...form, environment: e.target.value as Environment })} required disabled={!!editingDep}>
                    {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Version</label>
                  <input type="text" className="form-input" value={form.version || ''} onChange={e => setForm({ ...form, version: e.target.value })} maxLength={50} disabled={!!editingDep} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingDep ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showRollbackModal && rollbackTarget && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Rollback Deployment</h2>
              <button className="modal-close" onClick={() => setShowRollbackModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Rolling back deployment <strong>{rollbackTarget.deployment_number}</strong> for <strong>{rollbackTarget.application_name}</strong></p>
              <div className="form-group">
                <label className="form-label required">Reason for rollback</label>
                <textarea className="form-textarea" value={rollbackReason} onChange={e => setRollbackReason(e.target.value)} maxLength={500} required />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleRollback} disabled={!rollbackReason.trim()}>Rollback</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function getDepStatusColor(status: DeploymentStatus): string {
  switch (status) {
    case 'pending': return 'gray';
    case 'running': return 'blue';
    case 'success': return 'green';
    case 'failed': return 'red';
    case 'rolled_back': return 'orange';
    default: return 'gray';
  }
}