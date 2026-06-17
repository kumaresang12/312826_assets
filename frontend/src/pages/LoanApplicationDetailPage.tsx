import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, update_loan_application, submit_loan_application, approve_loan_application, reject_loan_application } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationUpdate, LoanApprovalRequest, LoanRejectionRequest } from '../types';
import { LOAN_TYPE_OPTIONS } from '../types';
export default function LoanApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [editForm, setEditForm] = useState<LoanApplicationUpdate>({});
  const [approvalForm, setApprovalForm] = useState<LoanApprovalRequest>({ approved_amount: 0, interest_rate: 0, approved_by: '' });
  const [rejectionForm, setRejectionForm] = useState<LoanRejectionRequest>({ rejection_reason: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_loan_application(id);
      setApplication(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSubmit = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await submit_loan_application(id);
      setToast('Application submitted for review');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(false); }
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_loan_application(id, editForm);
      setShowEditModal(false);
      setToast('Application updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleApprove = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await approve_loan_application(id, approvalForm);
      setShowApproveModal(false);
      setToast('Application approved');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(false); }
  };
  const handleReject = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await reject_loan_application(id, rejectionForm);
      setShowRejectModal(false);
      setToast('Application rejected');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(false); }
  };
  const openEdit = () => {
    if (!application) return;
    setEditForm({ requested_amount: application.requested_amount, tenure_months: application.tenure_months, purpose: application.purpose, collateral_details: application.collateral_details || undefined, notes: application.notes || undefined });
    setShowEditModal(true);
  };
  const openApprove = () => {
    if (!application) return;
    setApprovalForm({ approved_amount: application.requested_amount, interest_rate: 12, approved_by: '' });
    setShowApproveModal(true);
  };
  const openReject = () => {
    setRejectionForm({ rejection_reason: '' });
    setShowRejectModal(true);
  };
  const formatCurrency = (amount: number | null) => amount !== null ? `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-';
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'draft': return 'pill pill-gray';
      case 'submitted': return 'pill pill-blue';
      case 'under_review': return 'pill pill-purple';
      case 'approved': return 'pill pill-green';
      case 'rejected': return 'pill pill-red';
      case 'disbursed': return 'pill pill-teal';
      default: return 'pill pill-gray';
    }
  };
  const getLoanTypePillClass = (type: string) => {
    switch (type) {
      case 'personal': return 'pill pill-blue';
      case 'home': return 'pill pill-green';
      case 'auto': return 'pill pill-orange';
      case 'sme': return 'pill pill-purple';
      default: return 'pill pill-gray';
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!application) return <div className="error-message">Application not found</div>;
  const canSubmit = application.status === 'draft';
  const canApproveReject = ['submitted', 'under_review'].includes(application.status);
  const canEdit = ['draft', 'submitted'].includes(application.status);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canEdit && <button className="btn btn-primary" onClick={openEdit}>Edit</button>}
          {canSubmit && <button className="btn btn-success" onClick={handleSubmit} disabled={actionLoading}>{actionLoading ? 'Submitting...' : 'Submit'}</button>}
          {canApproveReject && <button className="btn btn-success" onClick={openApprove}>Approve</button>}
          {canApproveReject && <button className="btn btn-danger" onClick={openReject}>Reject</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Application Number</div><div className="detail-value">{application.application_number}</div></div>
          <div className="detail-item"><div className="detail-label">Customer</div><div className="detail-value">{application.customer_name}</div></div>
          <div className="detail-item"><div className="detail-label">Loan Type</div><div className="detail-value"><span className={getLoanTypePillClass(application.loan_type)}>{application.loan_type}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={getStatusPillClass(application.status)}>{application.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value">{formatCurrency(application.requested_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value">{formatCurrency(application.approved_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{application.interest_rate !== null ? `${application.interest_rate}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Tenure</div><div className="detail-value">{application.tenure_months} months</div></div>
          <div className="detail-item"><div className="detail-label">EMI Amount</div><div className="detail-value">{formatCurrency(application.emi_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{application.purpose}</div></div>
          <div className="detail-item"><div className="detail-label">Collateral Details</div><div className="detail-value">{application.collateral_details || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Credit Score</div><div className="detail-value">{application.credit_score || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Risk Rating</div><div className="detail-value">{application.risk_rating || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Approved By</div><div className="detail-value">{application.approved_by || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Approved At</div><div className="detail-value">{formatDate(application.approved_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Disbursed At</div><div className="detail-value">{formatDate(application.disbursed_at)}</div></div>
          {application.rejection_reason && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Rejection Reason</div><div className="detail-value" style={{ color: 'var(--danger)' }}>{application.rejection_reason}</div></div>}
          <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{application.notes || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(application.created_at)}</div></div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Requested Amount</label>
                <input type="number" className="form-input" value={editForm.requested_amount || ''} onChange={(e) => setEditForm({ ...editForm, requested_amount: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tenure (Months)</label>
                <input type="number" className="form-input" value={editForm.tenure_months || ''} onChange={(e) => setEditForm({ ...editForm, tenure_months: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose</label>
                <textarea className="form-textarea" value={editForm.purpose || ''} onChange={(e) => setEditForm({ ...editForm, purpose: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Details</label>
                <textarea className="form-textarea" value={editForm.collateral_details || ''} onChange={(e) => setEditForm({ ...editForm, collateral_details: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Application</h2>
              <button className="btn-icon" onClick={() => setShowApproveModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Approved Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={approvalForm.approved_amount || ''} onChange={(e) => setApprovalForm({ ...approvalForm, approved_amount: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Interest Rate (%) <span className="required">*</span></label>
                <input type="number" step="0.01" className="form-input" value={approvalForm.interest_rate || ''} onChange={(e) => setApprovalForm({ ...approvalForm, interest_rate: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Approved By <span className="required">*</span></label>
                <input className="form-input" value={approvalForm.approved_by} onChange={(e) => setApprovalForm({ ...approvalForm, approved_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={approvalForm.notes || ''} onChange={(e) => setApprovalForm({ ...approvalForm, notes: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={actionLoading}>{actionLoading ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Application</h2>
              <button className="btn-icon" onClick={() => setShowRejectModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejection Reason <span className="required">*</span></label>
                <textarea className="form-textarea" value={rejectionForm.rejection_reason} onChange={(e) => setRejectionForm({ rejection_reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={actionLoading}>{actionLoading ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}