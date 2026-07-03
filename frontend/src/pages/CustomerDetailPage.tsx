import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_customer, update_customer } from '../api-client'
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'
import type { Customer, CustomerUpdate } from '../types'

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<CustomerUpdate>({});
  const [updateLoading, setUpdateLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadCustomer();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCustomer = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await get_customer(id);
      setCustomer(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = () => {
    if (!customer) return;
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      annual_income: customer.annual_income,
      employment_type: customer.employment_type,
      status: customer.status,
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !customer) return;
    try {
      setUpdateLoading(true);
      const updatedCustomer = await update_customer(id, editForm);
      setCustomer(updatedCustomer);
      setShowEditModal(false);
      setToast('Customer updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdateLoading(false);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return 'Not specified';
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

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Customer Details</h1>
        </div>
        <div className="card">
          <div className="card-body">
            Loading customer details...
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Customer Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--danger-color)' }}>Error loading customer: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!customer) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" onClick={handleEditClick}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{customer.name}</h2>
          <span className={`status-pill status-${customer.status}`}>
            {customer.status.toUpperCase()}
          </span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Customer ID</div>
              <div className="detail-value">{customer.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{customer.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{customer.phone}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">PAN Number</div>
              <div className="detail-value">{customer.pan_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Annual Income</div>
              <div className="detail-value currency">{formatCurrency(customer.annual_income)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Employment Type</div>
              <div className="detail-value">
                {customer.employment_type ? (
                  <span className={`status-pill employment-${customer.employment_type}`}>
                    {customer.employment_type.replace('_', ' ').toUpperCase()}
                  </span>
                ) : 'Not specified'}
              </div>
            </div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Address</div>
              <div className="detail-value">{customer.address || 'Not provided'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDate(customer.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{formatDate(customer.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      className="form-input"
                      value={editForm.name || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      className="form-input"
                      type="email"
                      value={editForm.email || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {CUSTOMER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Annual Income</label>
                    <input
                      className="form-input"
                      type="number"
                      value={editForm.annual_income || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, annual_income: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select
                      className="form-select"
                      value={editForm.employment_type || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, employment_type: e.target.value as any }))}
                    >
                      <option value="">Select</option>
                      {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.address || ''}
                      onChange={e => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updateLoading}>
                  {updateLoading ? <span className="loading-spinner"></span> : null}
                  Update Customer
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