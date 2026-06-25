import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_exception, update_exception, approve_exception, reject_exception } from '../api-client';
import { SEVERITY_OPTIONS, EXCEPTION_UPDATE_STATUS_OPTIONS } from '../types';
import type { Exception, ExceptionUpdate, ExceptionApproval, ExceptionRejection, SourceSystem, Severity, ExceptionStatus, ExceptionUpdateStatus } from '../types';
export default function ExceptionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [exc, setExc] = useState<Exception | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [editForm, setEditForm] = useState<ExceptionUpdate>({});
  const [approvalForm, setApprovalForm] = useState<ExceptionApproval>({ resolved_by: '', resolution_notes: '' });
  const [rejectionForm, setRejectionForm] = useState<ExceptionRejection>({ resolved_by: '', resolution_notes: '' });
  const [actionPending, setActionPending] = useState(false);
  const loadException = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_exception(id);
      setExc(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadException(); }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleEdit = async () => {
    if (!exc) return;
    try {
      await update_exception(exc.id, editForm);
      showToast('Exception updated', 'success');
      setShowEditModal(false);
      loadException();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleApprove = async () => {
    if (!exc) return;
    setActionPending(true);
    try {
      await approve_exception(exc.id, approvalForm);
      showToast('Exception approved', 'success');
      setShowApproveModal(false);
      setApprovalForm({ resolved_by: '', resolution_notes: '' });
      loadException();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(false);
    }
  };
  const handleReject = async () => {
    if (!exc) return;
    setActionPending(true);
    try {
      await reject_exception(exc.id, rejectionForm);
      showToast('Exception rejected', 'success');
      setShowRejectModal(false);
      setRejectionForm({ resolved_by: '', resolution_notes: '' });
      loadException();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(false);
    }
  };
  const openEditModal = () => {
    if (!exc) return;
    setEditForm({ severity: exc.severity, status: exc.status === 'OPEN' || exc.status === 'UNDER_REVIEW' ? exc.status : undefined, resolution_notes: exc.resolution_notes || '' });
    setShowEditModal(true);
  };
  const getSeverityPill = (severity: Severity) => {
    const map: Record<Severity, string> = { LOW: 'pill-gray', MEDIUM: 'pill-yellow', HIGH: 'pill-orange', CRITICAL: 'pill-red' };
    return <span className={`pill ${map[severity]}`}>{severity}</span>;
  };
  const getStatusPill = (status: ExceptionStatus) => {
    const map: Record<ExceptionStatus, string> = { OPEN: 'pill-blue', UNDER_REVIEW: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red', AUTO_RESOLVED: 'pill-purple' };
    return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getSourcePill = (source: SourceSystem) => {
    const map: Record<SourceSystem, string> = { SAP_ERP: 'pill-blue', WMS: 'pill-green', PIM: 'pill-purple', SUPPLIER_PORTAL: 'pill-orange', MARKETPLACE: 'pill-teal' };
    return <span className={`pill ${map[source]}`}>{source.replace('_', ' ')}</span>;
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString();
  };
  const canResolve = exc && (exc.status === 'OPEN' || exc.status === 'UNDER_REVIEW');
  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }
  if (!exc) {
    return <div className="empty-state"><p>Exception not found</p><button className="btn btn-secondary" onClick={() => navigate('/exceptions')}>Back to Exceptions</button></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exception: {exc.exception_number}</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Exception Number</span><span className="detail-value">{exc.exception_number}</span></div>
            <div className="detail-item"><span className="detail-label">Type</span><span className="detail-value"><span className="pill pill-gray">{exc.exception_type.replace('_', ' ')}</span></span></div>
            <div className="detail-item"><span className="detail-label">Severity</span><span className="detail-value">{getSeverityPill(exc.severity)}</span></div>
            <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(exc.status)}</span></div>
            <div className="detail-item"><span className="detail-label">Source System</span><span className="detail-value">{getSourcePill(exc.source_system)}</span></div>
            <div className="detail-item"><span className="detail-label">Affected SKU</span><span className="detail-value">{exc.affected_sku || '-'}</span></div>
            <div className="detail-item"><span className="detail-label">Sync Job ID</span><span className="detail-value">{exc.sync_job_id || '-'}</span></div>
            <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{formatDate(exc.created_at)}</span></div>
          </div>
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-item"><span className="detail-label">Description</span><p className="detail-value">{exc.description}</p></div>
          </div>
          {(exc.source_value || exc.target_value) && (
            <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="detail-item"><span className="detail-label">Source Value</span><span className="detail-value">{exc.source_value || '-'}</span></div>
              <div className="detail-item"><span className="detail-label">Target Value</span><span className="detail-value">{exc.target_value || '-'}</span></div>
            </div>
          )}
          {exc.resolution_notes && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
              <div className="detail-item"><span className="detail-label">Resolution Notes</span><p className="detail-value">{exc.resolution_notes}</p></div>
              {exc.resolved_by && <div className="detail-item" style={{ marginTop: '0.5rem' }}><span className="detail-label">Resolved By</span><span className="detail-value">{exc.resolved_by}</span></div>}
              {exc.resolved_at && <div className="detail-item" style={{ marginTop: '0.5rem' }}><span className="detail-label">Resolved At</span><span className="detail-value">{formatDate(exc.resolved_at)}</span></div>}
            </div>
          )}
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/exceptions')}>Back</button>
            <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
            {canResolve && (
              <>
                <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>
                <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>
              </>
            )}
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Exception</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: (e.target.value as Severity) || undefined })}>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {canResolve && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: (e.target.value as ExceptionUpdateStatus) || undefined })}>
                    {EXCEPTION_UPDATE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Exception</h3>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Resolved By <span className="required">*</span></label>
                <input className="form-input" value={approvalForm.resolved_by} onChange={(e) => setApprovalForm({ ...approvalForm, resolved_by: e.target.value })} placeholder="Your name" />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes <span className="required">*</span></label>
                <textarea className="form-textarea" value={approvalForm.resolution_notes} onChange={(e) => setApprovalForm({ ...approvalForm, resolution_notes: e.target.value })} placeholder="Describe the resolution..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={!approvalForm.resolved_by || !approvalForm.resolution_notes || actionPending}>{actionPending ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Exception</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Resolved By <span className="required">*</span></label>
                <input className="form-input" value={rejectionForm.resolved_by} onChange={(e) => setRejectionForm({ ...rejectionForm, resolved_by: e.target.value })} placeholder="Your name" />
              </div>
              <div className="form-group">
                <label className="form-label">Rejection Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={rejectionForm.resolution_notes} onChange={(e) => setRejectionForm({ ...rejectionForm, resolution_notes: e.target.value })} placeholder="Describe why this is rejected..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={!rejectionForm.resolved_by || !rejectionForm.resolution_notes || actionPending}>{actionPending ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}