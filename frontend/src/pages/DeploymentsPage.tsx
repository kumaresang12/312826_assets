import { useState, useEffect } from 'react';
import { list_deployments, list_applications, create_deployment, update_deployment, delete_deployment, rollback_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, ApplicationResponse } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, DEPLOYMENT_TYPE_OPTIONS, TARGET_ENVIRONMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DeploymentResponse | null>(null);
  const [filters, setFilters] = useState<DeploymentListParams>({});
  const [form, setForm] = useState<DeploymentCreate>({ application_id: '', deployment_type: 'rolling', target_environment: 'staging' });
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const loadData = async (params: DeploymentListParams) => {
    setLoading(true);
    try {
      const [deploymentsRes, appsRes] = await Promise.all([
        list_deployments({ ...params, page }),
        list_applications({ page_size: 100 })
      ]);
      setDeployments(deploymentsRes.items);
      setTotal(deploymentsRes.total);
      setTotalPages(deploymentsRes.total_pages);
      setApps(appsRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleCreate = async () => {
    try {
      await create_deployment(form);
      setModalOpen(false);
      setForm({ application_id: '', deployment_type: 'rolling', target_environment: 'staging' });
      setToast('Deployment created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_deployment(editItem.id, editForm);
      setEditItem(null);
      setModalOpen(false);
      setToast('Deployment updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this deployment?')) return;
    try {
      await delete_deployment(id);
      setToast('Deployment deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleRollback = async (deployment: DeploymentResponse) => {
    const reason = window.prompt('Enter rollback reason:');
    if (!reason) return;
    try {
      await rollback_deployment(deployment.id, reason);
      setToast('Deployment rolled back');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (deployment: DeploymentResponse, status: DeploymentResponse['status']) => {
    try {
      await update_deployment(deployment.id, { status });
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (deployment: DeploymentResponse) => {
    setEditItem(deployment);
    setEditForm({ status: deployment.status, notes: deployment.notes || '' });
    setModalOpen(true);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ application_id: apps[0]?.id || '', deployment_type: 'rolling', target_environment: 'staging' });
    setModalOpen(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { queued: 'pill-gray', running: 'pill-blue', succeeded: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange' };
    return colors[status] || 'pill-gray';
  };
  const StatusPill = ({ deployment }: { deployment: DeploymentResponse }) => {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <span className={`pill ${getStatusPill(deployment.status)}`} onClick={() => setOpen(!open)}>{deployment.status.replace('_', ' ')}</span>
        {open && (
          <div className="status-dropdown">
            {DEPLOYMENT_STATUS_OPTIONS.map(s => (
              <button key={s} onClick={() => { handleStatusChange(deployment, s); setOpen(false); }}>{s.replace('_', ' ')}</button>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<DeploymentResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'deployment_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'target_environment', header: 'Environment' },
    { key: 'version', header: 'Version', render: (v) => v || '—' },
    { key: 'status', header: 'Status', render: (_, row) => <StatusPill deployment={row} /> },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(v as string).toLocaleString() : '—' },
    { key: 'completed_at', header: 'Completed', render: (v) => v ? new Date(v as string).toLocaleString() : '—' }
  ];
  if (loading && deployments.length === 0) return <div className="loading">Loading deployments...</div>;
  return (
    <div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Deployments ({total})</h3>
          <button className="btn btn-primary" onClick={openCreate}>+ New Deployment</button>
        </div>
        <div className="filters-bar">
          <select className="filter-input" value={filters.application_id || ''} onChange={e => { setFilters(f => ({ ...f, application_id: e.target.value || undefined })); setPage(1); }}>
            <option value="">All Applications</option>
            {apps.map(a => <option key={a.id} value={a.id}>{a.app_code}: {a.name}</option>)}
          </select>
          <select className="filter-input" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as DeploymentListParams['status'] || undefined })); setPage(1); }}>
            <option value="">All Statuses</option>
            {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-input" value={filters.deployment_type || ''} onChange={e => { setFilters(f => ({ ...f, deployment_type: e.target.value as DeploymentListParams['deployment_type'] || undefined })); setPage(1); }}>
            <option value="">All Types</option>
            {DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        {deployments.length === 0 ? (
          <div className="empty-state"><p>No deployments found.</p><button className="btn btn-primary" onClick={openCreate}>Create Deployment</button></div>
        ) : (
          <>
            <DataTable data={deployments} columns={columns} actions={(row) => (
              <div className="actions">
                <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                {(row.status === 'running' || row.status === 'succeeded') && (
                  <button className="action-btn" title="Rollback" onClick={() => handleRollback(row)}>↩️</button>
                )}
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
      {modalOpen && !editItem && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Deployment</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select application</option>{apps.map(a => <option key={a.id} value={a.id}>{a.app_code}: {a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Deployment Type</label><select className="form-select" value={form.deployment_type} onChange={e => setForm(f => ({ ...f, deployment_type: e.target.value as DeploymentCreate['deployment_type'] }))}>{DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Target Environment</label><select className="form-select" value={form.target_environment} onChange={e => setForm(f => ({ ...f, target_environment: e.target.value as DeploymentCreate['target_environment'] }))}>{TARGET_ENVIRONMENT_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Version</label><input className="form-input" value={form.version || ''} onChange={e => setForm(f => ({ ...f, version: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {modalOpen && editItem && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Deployment</h3><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DeploymentUpdate['status'] }))}>{DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}