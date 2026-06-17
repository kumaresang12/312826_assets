import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, submit_loan_application, approve_loan_application, reject_loan_application } from '../api-client';
import type { LoanApplicationResponse, ApprovalRequest, RejectionRequest, LoanType, LoanApplicationStatus, RiskRating } from '../types';
const LoanApplicationDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approvalData, setApprovalData] = useState<ApprovalRequest>({ approved_amount: 0, interest_rate: 0, term_months: 0 });
  const [rejectionData, setRejectionData] = useState<RejectionRequest>({ rejection_reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_loan_application(id);
      setApp(data);
      setApprovalData({ approved_amount: data.requested_amount, interest_rate: 5, term_months: data.requested_term_months });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSubmit = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    setSubmitting(true);
    try {
      await submit_loan_application(id);
      setToast({ message: 'Application submitted', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await approve_loan_application(id, approvalData);
      setToast({ message: 'Application approved', type: 'success' });
      setShowApproveModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleReject = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await reject_loan_application(id, rejectionData);
      setToast({ message: 'Application rejected', type: 'success' });
      setShowRejectModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
  const formatCurrency = (val: number | null) => val !== null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-';
  const statusPill = (status: LoanApplicationStatus) => {
    const map: Record<LoanApplicationStatus, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple'
    };
    return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const loanTypePill = (type: LoanType) => {
    const map: Record<LoanType, string> = { personal: 'pill-blue', home: 'pill-green', auto: 'pill-orange' };
    return <span className={`pill ${map[type]}`}>{type}</span>;
  };
  const riskPill = (risk: RiskRating | null) => {
    if (!risk) return '-';
    const map: Record<RiskRating, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${map[risk]}`}>{risk}</span>;
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!app) return null;
  const canSubmit = app.status === 'draft';
  const canReview = app.status === 'submitted' || app.status === 'under_review';
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h2 className="page-title">{app.application_number}</h2>
          {statusPill(app.status)}
          {loanTypePill(app.loan_type)}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {canSubmit && <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Submitting...' : 'Submit for Review'}</button>}
          {canReview && <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>}
          {canReview && <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Loan Details</h3>
          <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{app.customer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Requested Amount</span><span className="detail-value">{formatCurrency(app.requested_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Requested Term</span><span className="detail-value">{app.requested_term_months} months</span></div>
          <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value">{app.purpose}</span></div>
          {app.collateral_description && <div className="detail-row"><span className="detail-label">Collateral</span><span className="detail-value">{app.collateral_description}</span></div>}
          {app.collateral_value && <div className="detail-row"><span className="detail-label">Collateral Value</span><span className="detail-value">{formatCurrency(app.collateral_value)}</span></div>}
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Approval Details</h3>
          <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value">{formatCurrency(app.approved_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Interest Rate</span><span className="detail-value">{app.interest_rate !== null ? `${app.interest_rate}%` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Term</span><span className="detail-value">{app.term_months ? `${app.term_months} months` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Monthly Payment</span><span className="detail-value">{formatCurrency(app.monthly_payment)}</span></div>
          {app.rejection_reason && <div className="detail-row"><span className="detail-label">Rejection Reason</span><span className="detail-value" style={{ color: 'var(--danger)' }}>{app.rejection_reason}</span></div>}
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Risk Assessment</h3>
          <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{app.credit_score_at_application ?? '-'}</span></div>
          <div className="detail-row"><span className="detail-label">DTI Ratio</span><span className="detail-value">{app.dti_ratio !== null ? `${app.dti_ratio}%` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Risk Rating</span><span className="detail-value">{riskPill(app.risk_rating)}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Timeline</h3>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(app.created_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Submitted</span><span className="detail-value">{formatDate(app.submitted_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Decided</span><span className="detail-value">{formatDate(app.decided_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Disbursed</span><span className="detail-value">{formatDate(app.disbursed_at)}</span></div>
        </div>
      </div>
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Application</h3>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Approved Amount <span className="required">*</span></label>
                <input className="form-input" type="number" value={approvalData.approved_amount} onChange={(e) => setApprovalData({ ...approvalData, approved_amount: Number(e.target.value) })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Interest Rate (%) <span className="required">*</span></label>
                  <input className="form-input" type="number" step="0.01" value={approvalData.interest_rate} onChange={(e) => setApprovalData({ ...approvalData, interest_rate: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Term (months) <span className="required">*</span></label>
                  <input className="form-input" type="number" value={approvalData.term_months} onChange={(e) => setApprovalData({ ...approvalData, term_months: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input form-textarea" value={approvalData.notes || ''} onChange={(e) => setApprovalData({ ...approvalData, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" disabled={submitting} onClick={handleApprove}>{submitting ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Application</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejection Reason <span className="required">*</span></label>
                <textarea className="form-input form-textarea" value={rejectionData.rejection_reason} onChange={(e) => setRejectionData({ rejection_reason: e.target.value })} placeholder="Please provide a reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" disabled={submitting || !rejectionData.rejection_reason} onClick={handleReject}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default LoanApplicationDetailPage;