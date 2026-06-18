import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_deployment, update_deployment, rollback_deployment, list_validation_reports, create_validation_report } from '../api-client';
import type { DeploymentResponse, DeploymentUpdateRequest, RollbackRequest, ValidationReportResponse, ValidationReportCreateRequest } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, REPORT_TYPE_OPTIONS } from '../types';
export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deployment, setDeployment] = useState<DeploymentResponse | null>(null);
  const [reports, setReports] = useState<ValidationReportResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [showCreateReportModal, setShowCreateReportModal] = useState(false);
  const [editForm, setEditForm] = useState<DeploymentUpdateRequest>({});
  const [rollbackForm, setRollbackForm] = useState<RollbackRequest>({ reason: '' });
  const [reportForm, setReportForm] = useState<ValidationReportCreateRequest>({ deployment_id: '', report_type: 'unit_test' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [dep, reps] = await Promise.all([
          get_deployment(id),
          list_validation_reports({ deployment_id: id })
        ]);
        setDeployment(dep);
        setReports(reps.items);
        setReportForm(f => ({ ...f, deployment_id: id }));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!deployment) return;
    setEditForm({
      description: deployment.description,
      status: deployment.status,
      traffic_percentage: deployment.traffic_percentage
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_deployment(id, editForm);
      setDeployment(updated);
      setShowEditModal(false);
      setToast('Deployment updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleRollback = async () => {
    if (!id || !rollbackForm.reason) {
      setToast('Please provide a reason');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await rollback_deployment(id, rollbackForm);
      setDeployment(updated);
      setShowRollbackModal(false);
      setRollbackForm({ reason: '' });
      setToast('Rollback initiated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateReport = async () => {
    if (!reportForm.deployment_id || !reportForm.report_type) {
      setToast('Please fill required fields');
      return;
    }
    setSubmitting(true);
    try {
      const newReport = await create_validation_report(reportForm);
      setReports(r => [newReport, ...r]);
      setShowCreateReportModal(false);
      setReportForm({ deployment_id: id || '', report_type: 'unit_test' });
      setToast('Validation report created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  if (loading) return <div className="loading">Loading deployment...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!deployment) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployment: {deployment.name}</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={() => setShowRollbackModal(true)}>Rollback</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">Deployment Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Number</div><div className="detail-value">{deployment.deployment_number}</div></div>
            <div className="detail-item"><div className="detail-label">Environment</div><div className="detail-value">{deployment.environment_name}</div></div>
            <div className="detail-item"><div className="detail-label">Branch</div><div className="detail-value">{deployment.branch}</div></div>
            <div className="detail-item"><div className="detail-label">Commit SHA</div><div className="detail-value" style={{ fontFamily: 'monospace' }}>{deployment.commit_sha}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${deployment.status}`}>{deployment.status}</span></div></div>
            <div className="detail-item">
              <div className="detail-label">Traffic</div>
              <div className="detail-value">
                <div className="traffic-control">
                  <div className="progress-bar" style={{ width: 100 }}>
                    <div className="progress-fill" style={{ width: `${deployment.traffic_percentage}%` }} />
                  </div>
                  <span>{deployment.traffic_percentage}%</span>
                </div>
              </div>
            </div>
            <div className="detail-item"><div className="detail-label">Started At</div><div className="detail-value">{formatDate(deployment.started_at)}</div></div>
            <div className="detail-item"><div className="detail-label">Completed At</div><div className="detail-value">{formatDate(deployment.completed_at)}</div></div>
            <div className="detail-item"><div className="detail-label">Created At</div><div className="detail-value">{formatDate(deployment.created_at)}</div></div>
            <div className="detail-item"><div className="detail-label">Updated At</div><div className="detail-value">{formatDate(deployment.updated_at)}</div></div>
          </div>
          {deployment.description && (
            <div style={{ marginTop: 16 }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{deployment.description}</div>
            </div>
          )}
          {deployment.rollback_reason && (
            <div style={{ marginTop: 16 }}>
              <div className="detail-label">Rollback Reason</div>
              <div className="detail-value">{deployment.rollback_reason}</div>
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Validation Reports</span>
          <button className="btn btn-sm btn-primary" onClick={() => setShowCreateReportModal(true)}>+ Run Validation</button>
        </div>
        <div className="card-body">
          {reports.length === 0 ? (
            <div className="empty-state">No validation reports yet</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Passed</th>
                  <th>Failed</th>
                  <th>Coverage</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(r => (
                  <tr key={r.id}>
                    <td>{r.report_number}</td>
                    <td><span className={`pill pill-${r.report_type}`}>{r.report_type}</span></td>
                    <td><span className={`pill pill-${r.status}`}>{r.status}</span></td>
                    <td>{r.passed_tests ?? '-'}</td>
                    <td>{r.failed_tests ?? '-'}</td>
                    <td>{r.coverage_percentage !== null ? `${r.coverage_percentage}%` : '-'}</td>
                    <td>{formatDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Deployment</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DeploymentUpdateRequest['status'] }))}>
                  {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Traffic Percentage</label>
                <input className="form-input" type="number" min={0} max={100} value={editForm.traffic_percentage ?? 0} onChange={e => setEditForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showRollbackModal && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Rollback Deployment</span>
              <button className="modal-close" onClick={() => setShowRollbackModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="form-textarea" value={rollbackForm.reason} onChange={e => setRollbackForm({ reason: e.target.value })} placeholder="Explain why you are rolling back..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleRollback} disabled={submitting}>{submitting ? 'Rolling back...' : 'Rollback'}</button>
            </div>
          </div>
        </div>
      )}
      {showCreateReportModal && (
        <div className="modal-overlay" onClick={() => setShowCreateReportModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Run Validation</span>
              <button className="modal-close" onClick={() => setShowCreateReportModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Report Type</label>
                <select className="form-select" value={reportForm.report_type} onChange={e => setReportForm(f => ({ ...f, report_type: e.target.value as ValidationReportCreateRequest['report_type'] }))}>
                  {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={reportForm.description || ''} onChange={e => setReportForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateReportModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateReport} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}