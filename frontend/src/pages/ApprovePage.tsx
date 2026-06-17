import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, approve_loan_application, reject_loan_application } from '../api-client';
import type { LoanApplicationResponse, LoanApprovalRequest, LoanRejectionRequest } from '../types';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
}
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approveForm, setApproveForm] = useState<LoanApprovalRequest>({ approved_amount: 0, interest_rate: 0 });
  const [rejectForm, setRejectForm] = useState<LoanRejectionRequest>({ rejection_reason: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_loan_application(id);
        setApplication(data);
        setApproveForm({ approved_amount: data.requested_amount, interest_rate: 12 });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await approve_loan_application(id, approveForm);
      setApplication(updated);
      setShowApproveModal(false);
      setToast('Application approved successfully');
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
      const updated = await reject_loan_application(id, rejectForm);
      setApplication(updated);
      setShowRejectModal(false);
      setToast('Application rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!application) return <div className="error">Application not found</div>;
  const canApprove = ['submitted', 'under_review'].includes(application.status);
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Application {application.application_number}</h1>
          <p className="detail-subtitle">{application.customer_name}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canApprove && <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>}
          {canApprove && <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Application Details</h3>
          <div className="detail-row"><span className="detail-label">Loan Type</span><span className="detail-value"><span className={`pill pill-${application.loan_type}`}>{application.loan_type}</span></span></div>
          <div className="detail-row"><span className="detail-label">Requested Amount</span><span className="detail-value">{formatCurrency(application.requested_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value">{application.approved_amount ? formatCurrency(application.approved_amount) : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Tenure</span><span className="detail-value">{application.tenure_months} months</span></div>
          <div className="detail-row"><span className="detail-label">Interest Rate</span><span className="detail-value">{application.interest_rate ? `${application.interest_rate}%` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value">{application.purpose}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Status Information</h3>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${application.status}`}>{application.status.replace('_', ' ')}</span></span></div>
          <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{application.credit_score || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Collateral</span><span className="detail-value">{application.collateral_details || '-'}</span></div>
          {application.rejection_reason && <div className="detail-row"><span className="detail-label">Rejection Reason</span><span className="detail-value">{application.rejection_reason}</span></div>}
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(application.created_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{formatDate(application.updated_at)}</span></div>
        </div>
      </div>
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Loan</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Approved Amount (₹)</label>
                <input type="number" className="form-input" value={approveForm.approved_amount} onChange={e => setApproveForm(f => ({ ...f, approved_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Interest Rate (%)</label>
                <input type="number" step="0.1" className="form-input" value={approveForm.interest_rate} onChange={e => setApproveForm(f => ({ ...f, interest_rate: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea className="form-textarea" value={approveForm.remarks || ''} onChange={e => setApproveForm(f => ({ ...f, remarks: e.target.value }))} />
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
              <h2 className="modal-title">Reject Loan</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Rejection Reason</label>
                <textarea className="form-textarea" value={rejectForm.rejection_reason} onChange={e => setRejectForm(f => ({ ...f, rejection_reason: e.target.value }))} />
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