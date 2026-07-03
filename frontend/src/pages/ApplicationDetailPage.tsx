import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan_application, approve_loan_application, reject_loan_application, update_loan_application, get_customers } from '../api-client'
import { LOAN_TYPE_OPTIONS } from '../types'
import type { LoanApplication, LoanApplicationUpdate, ApprovalRequest, RejectionRequest, Customer } from '../types'

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplication | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [approvalForm, setApprovalForm] = useState<ApprovalRequest>({
    approved_amount: 0,
    interest_rate: 0,
    tenure_months: 0,
    conditions: '',
  });
  const [rejectionForm, setRejectionForm] = useState<RejectionRequest>({
    rejection_reason: '',
  });
  const [editForm, setEditForm] = useState<LoanApplicationUpdate>({});
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadApplication();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadApplication = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const appData = await get_loan_application(id);
      setApplication(appData);
      
      const customerData = await get_customers({ 
        page_size: 1000
      });
      const foundCustomer = customerData.data.find(c => c.id === appData.customer_id);
      setCustomer(foundCustomer || null);
      
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = () => {
    if (!application) return;
    setApprovalForm({
      approved_amount: application.requested_amount,
      interest_rate: 12,
      tenure_months: application.tenure_months,
      conditions: '',
    });
    setShowApproveModal(true);
  };

  const handleApprovalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setActionLoading(true);
      await approve_loan_application(id, approvalForm);
      setShowApproveModal(false);
      setToast('Application approved successfully');
      loadApplication();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setActionLoading(true);
      await reject_loan_application(id, rejectionForm);
      setShowRejectModal(false);
      setToast('Application rejected');
      loadApplication();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditClick = () => {
    if (!application) return;
    setEditForm({
      requested_amount: application.requested_amount,
      tenure_months: application.tenure_months,
      purpose: application.purpose,
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setActionLoading(true);
      await update_loan_application(id, editForm);
      setShowEditModal(false);
      setToast('Application updated successfully');
      loadApplication();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return 'N/A';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const canApprove = application?.status === 'submitted' || application?.status === 'under_review';
  const canReject = application?.status === 'submitted' || application?.status === 'under_review';
  const canEdit = application?.status === 'submitted';

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Application Details</h1>
        </div>
        <div className="card">
          <div className="card-body">
            Loading application details...
          </div>
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Application Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--danger-color)' }}>Error loading application: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application Details</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {canApprove && (
            <button className="btn btn-success" onClick={handleApprove}>
              Approve
            </button>
          )}
          {canReject && (
            <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>
              Reject
            </button>
          )}
          {canEdit && (
            <button className="btn btn-primary" onClick={handleEditClick}>
              Edit
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application #{application.application_number}</h2>
          <span className={`status-pill status-${application.status}`}>
            {application.status.replace('_', ' ').toUpperCase()}
          </span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Application ID</div>
              <div className="detail-value">{application.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Customer</div>
              <div className="detail-value">{customer ? customer.name : 'Unknown Customer'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Loan Type</div>
              <div className="detail-value">{application.loan_type.toUpperCase()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Requested Amount</div>
              <div className="detail-value currency">{formatCurrency(application.requested_amount)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Tenure</div>
              <div className="detail-value">{application.tenure_months} months</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Risk Score</div>
              <div className="detail-value">{application.risk_score || 'Not calculated'}</div>
            </div>
            {application.approved_amount && (
              <div className="detail-item">
                <div className="detail-label">Approved Amount</div>
                <div className="detail-value currency">{formatCurrency(application.approved_amount)}</div>
              </div>
            )}
            {application.interest_rate && (
              <div className="detail-item">
                <div className="detail-label">Interest Rate</div>
                <div className="detail-value">{application.interest_rate}% p.a.</div>
              </div>
            )}
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Purpose</div>
              <div className="detail-value">{application.purpose || 'Not specified'}</div>
            </div>
            {application.conditions && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Conditions</div>
                <div className="detail-value">{application.conditions}</div>
              </div>
            )}
            {application.rejection_reason && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Rejection Reason</div>
                <div className="detail-value">{application.rejection_reason}</div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDate(application.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{formatDate(application.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>

      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Application</h2>
              <button onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleApprovalSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Approved Amount *</label>
                    <input
                      className="form-input"
                      type="number"
                      required
                      min="1"
                      value={approvalForm.approved_amount}
                      onChange={e => setApprovalForm(prev => ({ ...prev, approved_amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interest Rate (% p.a.) *</label>
                    <input
                      className="form-input"
                      type="number"
                      step="0.01"
                      required
                      min="0"
                      value={approvalForm.interest_rate}
                      onChange={e => setApprovalForm(prev => ({ ...prev, interest_rate: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (Months) *</label>
                    <input
                      className="form-input"
                      type="number"
                      required
                      min="1"
                      value={approvalForm.tenure_months}
                      onChange={e => setApprovalForm(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Conditions</label>
                    <textarea
                      className="form-textarea"
                      value={approvalForm.conditions || ''}
                      onChange={e => setApprovalForm(prev => ({ ...prev, conditions: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={actionLoading}>
                  {actionLoading ? <span className="loading-spinner"></span> : null}
                  Approve Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Application</h2>
              <button onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Rejection Reason *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={rejectionForm.rejection_reason}
                    onChange={e => setRejectionForm(prev => ({ ...prev, rejection_reason: e.target.value }))}
                    placeholder="Provide reason for rejection..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger" disabled={actionLoading}>
                  {actionLoading ? <span className="loading-spinner"></span> : null}
                  Reject Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Requested Amount</label>
                    <input
                      className="form-input"
                      type="number"
                      min="1"
                      value={editForm.requested_amount || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, requested_amount: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (Months)</label>
                    <input
                      className="form-input"
                      type="number"
                      min="1"
                      value={editForm.tenure_months || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, tenure_months: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Purpose</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.purpose || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, purpose: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                  {actionLoading ? <span className="loading-spinner"></span> : null}
                  Update Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}