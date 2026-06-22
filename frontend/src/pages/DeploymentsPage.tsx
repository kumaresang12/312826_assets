import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_deployments, create_deployment, delete_deployment, rollback_deployment, list_applications } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DeploymentResponse, DeploymentCreate, DeploymentListParams, ApplicationResponse } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, DEPLOYMENT_STRATEGY_OPTIONS } from '../types';

function getStatusPill(status: string): string {
  const map: Record<string, string> = { queued: 'pill-gray', running: 'pill-blue', success: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange' };
  return map[status] || 'pill-gray';
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DeploymentListParams>({ status: '', deployment_type: '', application_id: '' });
  const [showModal, setShowModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [rollbackDep, setRollbackDep] = useState<DeploymentResponse | null>(null);
  const [rollbackReason, setRollbackReason] = useState('');
  const [form, setForm] = useState<DeploymentCreate>({ application_id: '', deployment_type: 'rolling', notes: '' });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const loadData = async (params: DeploymentListParams) => {
    setLoading(true);
    try {
      const [depRes, appRes] = await Promise.all([list_deployments({ ...params, page, page_size: 20 }), list_applications({ page_size: 100 })]);
      setDeployments(depRes.items);
      setTotal(depRes.total);
      setTotalPages(depRes.total_pages);
      setApplications(appRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_deployment(form);
      setShowModal(false);
      setForm({ application_id: '', deployment_type: 'rolling', notes: '' });
      loadData(filters);
      setToast('Deployment started');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (dep: DeploymentResponse) => {
    if (!window.confirm(`Delete deployment "${dep.deployment_number}"?`)) return;
    try { await delete_deployment(dep.id); loadData(filters); setToast('Deployment deleted'); }
    catch (e) { setToast((e as Error).message); }
  };

  const openRollback = (dep: DeploymentResponse) => {
    setRollbackDep(dep);
    setRollbackReason('');
    setShowRollbackModal(true);
  };

  const handleRollback = async () => {
    if (!rollbackDep) return;
    setSubmitting(true);
    try {
      await rollback_deployment(rollbackDep.id, { reason: rollbackReason });
      setShowRollbackModal(false);
      loadData(filters);
      setToast('Rollback initiated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const columns: Column<DeploymentResponse>[] = [
    { key: 'deployment_number', header: 'Deployment' },
    { key: 'application_code', header: 'App Code' },
    { key: 'application_name', header: 'Application' },
    { key: 'deployment_type', header: 'Type', render: v => (v as string).replace('_', ' ') },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as string)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(v as string).toLocaleString() : '-' },
    { key: 'duration_seconds', header: 'Duration', render: v => formatDuration(v as number | null) },
    { key: 'id' as keyof DeploymentResponse, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        {(row.status === 'running' || row.status === 'success') && <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); openRollback(row); }}>Rollback</button>}
        {(row.status === 'success' || row.status === 'failed' || row.status === 'rolled_back') && <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>}
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ application_id: '', deployment_type: 'rolling', notes: '' }); setShowModal(true); }}>+ New Deployment</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Application</label>
            <select className="filter-select" value={filters.application_id || ''} onChange={e => { setFilters(f => ({ ...f, application_id: e.target.value })); setPage(1); }}>
              <option value="">All Applications</option>
              {applications.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as DeploymentListParams['status'] })); setPage(1); }}>
              <option value="">All Statuses</option>
              {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select className="filter-select" value={filters.deployment_type || ''} onChange={e => { setFilters(f => ({ ...f, deployment_type: e.target.value as DeploymentListParams['deployment_type'] })); setPage(1); }}>
              <option value="">All Types</option>
              {DEPLOYMENT_STRATEGY_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={deployments} columns={columns} keyField="id" onRowClick={row => navigate(`/deployments/${row.id}`)} />}
        <div className="pagination">
          <span className="pagination-info">Showing {deployments.length} of {total}</span>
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
            <div className="modal-header"><h3 className="modal-title">New Deployment</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select application</option>{applications.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Deployment Type</label><select className="form-select" value={form.deployment_type} onChange={e => setForm(f => ({ ...f, deployment_type: e.target.value as typeof form.deployment_type }))}>{DEPLOYMENT_STRATEGY_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.application_id}>{submitting ? 'Starting...' : 'Start Deployment'}</button></div>
          </div>
        </div>
      )}
      {showRollbackModal && rollbackDep && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Rollback {rollbackDep.deployment_number}</h3><button className="modal-close" onClick={() => setShowRollbackModal(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Are you sure you want to rollback this deployment?</p>
              <div className="form-group"><label className="form-label">Reason (optional)</label><textarea className="form-textarea" value={rollbackReason} onChange={e => setRollbackReason(e.target.value)} placeholder="Enter reason for rollback" /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleRollback} disabled={submitting}>{submitting ? 'Rolling back...' : 'Confirm Rollback'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}