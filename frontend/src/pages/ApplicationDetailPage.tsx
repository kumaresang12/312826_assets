import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, approve_application, reject_application, get_customers } from '../api-client';
import type { ApplicationResponse, ApplicationRequest, CustomerResponse } from '../types';
import { PRODUCT_TYPE_OPTIONS } from '../types';

function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationRequest | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [appResponse, customersResponse] = await Promise.all([
        get_application(id),
        get_customers({ page_size: 1000 })
      ]);
      setApplication(appResponse);
      setCustomers(customersResponse.customers);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!application || !editForm) return;
    try {
      const updated = await update_application(application.id, editForm);
      setApplication(updated);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Application updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleApprove = async () => {
    if (!application) return;
    const notes = window.prompt('Enter approval notes:');
    if (!notes) return;
    
    setActionLoading(true);
    try {
      const updated = await approve_application(application.id, notes);
      setApplication(updated);
      setToast('Application approved');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!application) return;
    const reason = window.prompt('Enter rejection reason:');
    if (!reason) return;
    
    setActionLoading(true);
    try {
      const updated = await reject_application(application.id, reason);
      setApplication(updated);
      setToast('Application rejected');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = () => {
    if (!application) return;
    setEditForm({
      customer_id: application.customer_id,
      product_type: application.product_type,
      loan_amount: application.loan_amount,
      loan_purpose: application.loan_purpose,
      employment_income: application.employment_income,
      credit_score: application.credit_score
    });
    setShowEditModal(true);
  };

  if (loading) {
    return <div className="loading">Loading application...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!application) {
    return <div className="error">Application not found</div>;
  }

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Application Details</h1>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-outline" onClick={openEditModal}>
            Edit
          </button>
          {application.status === 'submitted' && (
            <>
              <button 
                className="btn btn-success" 
                onClick={handleApprove}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Approve'}
              </button>
              <button 
                className="btn btn-error" 
                onClick={handleReject}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Reject'}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application #{application.application_number}</h2>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Customer</div>
              <div className="detail-value">{application.customer_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Product Type</div>
              <div className="detail-value">{application.product_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Loan Amount</div>
              <div className="detail-value">${application.loan_amount.toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill pill-${application.status}`}>
                  {application.status}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Risk Score</div>
              <div className="detail-value">{application.risk_score}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Loan Purpose</div>
              <div className="detail-value">{application.loan_purpose || 'Not specified'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Employment Income</div>
              <div className="detail-value">
                {application.employment_income ? `$${application.employment_income.toLocaleString()}` : 'Not provided'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Credit Score</div>
              <div className="detail-value">{application.credit_score || 'Not provided'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(application.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(application.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Customer <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={editForm.customer_id}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, customer_id: e.target.value }) : null)}
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.first_name} {customer.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Product Type <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={editForm.product_type}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, product_type: e.target.value as any }) : null)}
                    required
                  >
                    {PRODUCT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Loan Amount <span className="form-required">*</span>
                  </label>
                  <input
                    type="number"
                    className="form-input"
                    min="1000"
                    max="10000000"
                    value={editForm.loan_amount}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, loan_amount: Number(e.target.value) }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Loan Purpose</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={200}
                    value={editForm.loan_purpose || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, loan_purpose: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Income</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.employment_income || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, employment_income: Number(e.target.value) }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Score</label>
                  <input
                    type="number"
                    className="form-input"
                    min="300"
                    max="850"
                    value={editForm.credit_score || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, credit_score: Number(e.target.value) }) : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ApplicationDetailPage;