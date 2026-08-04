import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, update_loan_application, approve_loan_application, reject_loan_application, get_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationRequest, ApprovalRequest, RejectionRequest, CustomerResponse } from '../types';
import { LOAN_TYPE_OPTIONS } from '../types';

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [form, setForm] = useState<LoanApplicationRequest>({
    customer_id: '',
    loan_type: 'personal',
    requested_amount: 0,
    purpose: '',
    tenure_months: 12,
    monthly_income: null,
    existing_emi: null,
    collateral_details: null,
  });
  const [approvalForm, setApprovalForm] = useState<ApprovalRequest>({
    approved_amount: 0,
    interest_rate: 0,
    tenure_months: 12,
    comments: '',
  });
  const [rejectionForm, setRejectionForm] = useState<RejectionRequest>({
    reason: '',
  });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadApplication = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await get_loan_application(id);
      setApplication(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const data = await get_customers({ page_size: 100 });
      setCustomers(data.customers);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  useEffect(() => {
    loadApplication();
    loadCustomers();
  }, [id]);

  const handleEdit = () => {
    if (!application) return;
    setForm({
      customer_id: application.customer_id,
      loan_type: application.loan_type,
      requested_amount: application.requested_amount,
      purpose: application.purpose,
      tenure_months: application.tenure_months,
      monthly_income: application.monthly_income,
      existing_emi: application.existing_emi,
      collateral_details: application.collateral_details,
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setSubmitting(true);
      const updated = await update_loan_application(id, form);
      setApplication(updated);
      setShowEditModal(false);
      setToast('Application updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = () => {
    if (!application) return;
    setApprovalForm({
      approved_amount: application.requested_amount,
      interest_rate: 12,
      tenure_months: application.tenure_months,
      comments: '',
    });
    setShowApprovalModal(true);
  };

  const handleApprovalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setSubmitting(true);
      const updated = await approve_loan_application(id, approvalForm);
      setApplication(updated);
      setShowApprovalModal(false);
      setToast('Application approved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setSubmitting(true);
      const updated = await reject_loan_application(id, rejectionForm);
      setApplication(updated);
      setShowRejectionModal(false);
      setToast('Application rejected');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-IN');
  };

  if (loading) {
    return (
      <div>
        <div className="topbar">
          <h1 className="page-title">Application Details</h1>
        </div>
        <div className="loading">Loading application...</div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div>
        <div className="topbar">
          <h1 className="page-title">Application Details</h1>
        </div>
        <div className="error">Error: {error || 'Application not found'}</div>
      </div>
    );
  }

  const canApprove = application.status === 'submitted' || application.status === 'under_review';
  const canReject = application.status === 'submitted' || application.status === 'under_review';

  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Application Details</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit Application
          </button>
          {canApprove && (
            <button className="btn btn-success" onClick={handleApprove}>
              Approve
            </button>
          )}
          {canReject && (
            <button className="btn btn-danger" onClick={() => setShowRejectionModal(true)}>
              Reject
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button style={{ float: 'right', background: 'none', border: 'none' }} onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{application.application_number}</h2>
          <span className={`pill pill-${application.status}`}>{application.status}</span>
        </div>

        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Application ID</div>
              <div className="detail-value">{application.id}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Customer</div>
              <div className="detail-value">{application.customer_name}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Loan Type</div>
              <div className="detail-value">{application.loan_type}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Requested Amount</div>
              <div className="detail-value">{formatCurrency(application.requested_amount)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Approved Amount</div>
              <div className="detail-value">{formatCurrency(application.approved_amount)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Tenure</div>
              <div className="detail-value">{application.tenure_months} months</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Interest Rate</div>
              <div className="detail-value">{application.interest_rate ? `${application.interest_rate}%` : '-'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Monthly Income</div>
              <div className="detail-value">{formatCurrency(application.monthly_income)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Existing EMI</div>
              <div className="detail-value">{formatCurrency(application.existing_emi)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Risk Score</div>
              <div className="detail-value">{application.risk_score ? `${application.risk_score.toFixed(1)}%` : '-'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDate(application.created_at)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{formatDate(application.updated_at)}</div>
            </div>
          </div>

          <div className="detail-item" style={{ marginTop: '20px' }}>
            <div className="detail-label">Purpose</div>
            <div className="detail-value">{application.purpose}</div>
          </div>

          {application.collateral_details && (
            <div className="detail-item" style={{ marginTop: '20px' }}>
              <div className="detail-label">Collateral Details</div>
              <div className="detail-value">{application.collateral_details}</div>
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-select"
                    value={form.customer_id}
                    onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>{customer.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Loan Type *</label>
                  <select
                    className="form-select"
                    value={form.loan_type}
                    onChange={(e) => setForm({ ...form, loan_type: e.target.value as any })}
                    required
                  >
                    {LOAN_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Requested Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.requested_amount}
                    onChange={(e) => setForm({ ...form, requested_amount: Number(e.target.value) })}
                    required
                    min="1000"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Purpose *</label>
                  <textarea
                    className="form-textarea"
                    value={form.purpose}
                    onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tenure (Months) *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.tenure_months}
                    onChange={(e) => setForm({ ...form, tenure_months: Number(e.target.value) })}
                    required
                    min="1"
                    max="360"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Monthly Income</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.monthly_income ?? ''}
                    onChange={(e) => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Existing EMI</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.existing_emi ?? ''}
                    onChange={(e) => setForm({ ...form, existing_emi: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Collateral Details</label>
                  <textarea
                    className="form-textarea"
                    value={form.collateral_details ?? ''}
                    onChange={(e) => setForm({ ...form, collateral_details: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApprovalModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Approve Application</h3>
              <button className="btn btn-secondary" onClick={() => setShowApprovalModal(false)}>×</button>
            </div>
            <form onSubmit={handleApprovalSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Approved Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={approvalForm.approved_amount}
                    onChange={(e) => setApprovalForm({ ...approvalForm, approved_amount: Number(e.target.value) })}
                    required
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Interest Rate (%) *</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    value={approvalForm.interest_rate}
                    onChange={(e) => setApprovalForm({ ...approvalForm, interest_rate: Number(e.target.value) })}
                    required
                    min="0"
                    max="100"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tenure (Months) *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={approvalForm.tenure_months}
                    onChange={(e) => setApprovalForm({ ...approvalForm, tenure_months: Number(e.target.value) })}
                    required
                    min="1"
                    max="360"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Comments</label>
                  <textarea
                    className="form-textarea"
                    value={approvalForm.comments}
                    onChange={(e) => setApprovalForm({ ...approvalForm, comments: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApprovalModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={submitting}>
                  {submitting ? 'Approving...' : 'Approve'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectionModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Reject Application</h3>
              <button className="btn btn-secondary" onClick={() => setShowRejectionModal(false)}>×</button>
            </div>
            <form onSubmit={handleRejectionSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Rejection Reason *</label>
                  <textarea
                    className="form-textarea"
                    value={rejectionForm.reason}
                    onChange={(e) => setRejectionForm({ ...rejectionForm, reason: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectionModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger" disabled={submitting}>
                  {submitting ? 'Rejecting...' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}