import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, submit_loan_application, approve_loan_application, reject_loan_application } from '../api-client';
import type { LoanApplicationResponse, LoanApprovalRequest, LoanRejectionRequest } from '../types';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB');
}
function formatCurrency(amount: number | null): string {
  if (amount === null) return '-';
  return '₹' + amount.toLocaleString('en-IN');
}
function getLoanTypePillClass(type: string): string {
  if (type === 'personal') return 'pill pill-blue';
  if (type === 'home') return 'pill pill-green';
  if (type === 'auto') return 'pill pill-orange';
  return 'pill pill-purple';
}
function getStatusPillClass(status: string): string {
  if (status === 'draft') return 'pill pill-gray';
  if (status === 'submitted') return 'pill pill-blue';
  if (status === 'under_review') return 'pill pill-yellow';
  if (status === 'approved') return 'pill pill-green';
  if (status === 'rejected') return 'pill pill-red';
  return 'pill pill-purple';
}
function getRiskPillClass(risk: string | null): string {
  if (risk === 'low') return 'pill pill-green';
  if (risk === 'medium') return 'pill pill-yellow';
  if (risk === 'high') return 'pill pill-red';
  return 'pill pill-gray';
}
export default function LoanApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approvalForm, setApprovalForm] = useState<LoanApprovalRequest>({ amount_approved: 0, interest_rate: 0, approved_by: '' });
  const [rejectionForm, setRejectionForm] = useState<LoanRejectionRequest>({ rejection_reason: '' });
  const loadApplication = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_loan_application(id);
      setApp(data);
      setApprovalForm({ amount_approved: data.amount_requested, interest_rate: 10, approved_by: '' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadApplication();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSubmitApp = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    setSubmitting(true);
    try {
      await submit_loan_application(id);
      setToast('Application submitted successfully');
      loadApplication();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await approve_loan_application(id, approvalForm);
      setToast('Application approved successfully');
      setShowApproveModal(false);
      loadApplication();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleReject = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await reject_loan_application(id, rejectionForm);
      setToast('Application rejected');
      setShowRejectModal(false);
      loadApplication();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!app) return null;
  const canSubmit = app.status === 'draft';
  const canReview = app.status === 'submitted' || app.status === 'under_review';
  return (
    <div className="detail-page">
      <div className="card">
        <div className="detail-header">
          <div>
            <h2 className="detail-title">{app.application_number}</h2>
            <p className="detail-subtitle">{app.customer_name}</p>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/loan-applications')}>← Back</button>
            {canSubmit && <button className="btn btn-primary" onClick={handleSubmitApp} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>}
            {canReview && <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>}
            {canReview && <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>}
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-section">
            <h4>Loan Details</h4>
            <div className="detail-field"><div className="label">Loan Type</div><div className="value"><span className={getLoanTypePillClass(app.loan_type)}>{app.loan_type}</span></div></div>
            <div className="detail-field"><div className="label">Amount Requested</div><div className="value">{formatCurrency(app.amount_requested)}</div></div>
            <div className="detail-field"><div className="label">Amount Approved</div><div className="value">{formatCurrency(app.amount_approved)}</div></div>
            <div className="detail-field"><div className="label">Interest Rate</div><div className="value">{app.interest_rate ? `${app.interest_rate}%` : '-'}</div></div>
            <div className="detail-field"><div className="label">Tenure</div><div className="value">{app.tenure_months} months</div></div>
            <div className="detail-field"><div className="label">Purpose</div><div className="value">{app.purpose}</div></div>
          </div>
          <div className="detail-section">
            <h4>Status & Risk</h4>
            <div className="detail-field"><div className="label">Status</div><div className="value"><span className={getStatusPillClass(app.status)}>{app.status.replace('_', ' ')}</span></div></div>
            <div className="detail-field"><div className="label">Risk Score</div><div className="value">{app.risk_score ?? '-'}</div></div>
            <div className="detail-field"><div className="label">Risk Category</div><div className="value">{app.risk_category ? <span className={getRiskPillClass(app.risk_category)}>{app.risk_category}</span> : '-'}</div></div>
            {app.rejection_reason && <div className="detail-field"><div className="label">Rejection Reason</div><div className="value">{app.rejection_reason}</div></div>}
          </div>
          <div className="detail-section">
            <h4>Additional Info</h4>
            {app.collateral_value && <div className="detail-field"><div className="label">Collateral Value</div><div className="value">{formatCurrency(app.collateral_value)}</div></div>}
            {app.vehicle_age_years !== null && <div className="detail-field"><div className="label">Vehicle Age</div><div className="value">{app.vehicle_age_years} years</div></div>}
            {app.business_age_years !== null && <div className="detail-field"><div className="label">Business Age</div><div className="value">{app.business_age_years} years</div></div>}
            <div className="detail-field"><div className="label">Approved By</div><div className="value">{app.approved_by || '-'}</div></div>
            <div className="detail-field"><div className="label">Approved At</div><div className="value">{formatDate(app.approved_at)}</div></div>
            <div className="detail-field"><div className="label">Disbursed At</div><div className="value">{formatDate(app.disbursed_at)}</div></div>
            <div className="detail-field"><div className="label">Created At</div><div className="value">{formatDate(app.created_at)}</div></div>
          </div>
        </div>
      </div>
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Approve Application</h3>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Amount Approved <span className="required">*</span></label>
                <input type="number" className="input" value={approvalForm.amount_approved} onChange={e => setApprovalForm(f => ({ ...f, amount_approved: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label>Interest Rate (%) <span className="required">*</span></label>
                <input type="number" step="0.1" className="input" value={approvalForm.interest_rate} onChange={e => setApprovalForm(f => ({ ...f, interest_rate: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label>Approved By <span className="required">*</span></label>
                <input type="text" className="input" value={approvalForm.approved_by} onChange={e => setApprovalForm(f => ({ ...f, approved_by: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={submitting}>{submitting ? 'Processing...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Reject Application</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Rejection Reason <span className="required">*</span></label>
                <textarea className="input" value={rejectionForm.rejection_reason} onChange={e => setRejectionForm({ rejection_reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={submitting}>{submitting ? 'Processing...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}