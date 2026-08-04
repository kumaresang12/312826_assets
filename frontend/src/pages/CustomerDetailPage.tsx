import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerRequest } from '../types';
import { CUSTOMER_TYPE_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<CustomerRequest>({
    name: '',
    email: '',
    phone: '',
    customer_type: 'individual',
    date_of_birth: null,
    address: null,
    annual_income: null,
    employment_type: null,
    pan_number: null,
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadCustomer = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await get_customer(id);
      setCustomer(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomer();
  }, [id]);

  const handleEdit = () => {
    if (!customer) return;
    setForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      customer_type: customer.customer_type,
      date_of_birth: customer.date_of_birth,
      address: customer.address,
      annual_income: customer.annual_income,
      employment_type: customer.employment_type,
      pan_number: customer.pan_number,
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_customer(id, form);
      setCustomer(updated);
      setShowEditModal(false);
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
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
          <h1 className="page-title">Customer Details</h1>
        </div>
        <div className="loading">Loading customer...</div>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div>
        <div className="topbar">
          <h1 className="page-title">Customer Details</h1>
        </div>
        <div className="error">Error: {error || 'Customer not found'}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Customer Details</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit Customer
          </button>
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
          <h2 className="card-title">{customer.name}</h2>
          <span className={`pill pill-${customer.kyc_status}`}>{customer.kyc_status}</span>
        </div>

        <div className="card-content">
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
              <div className="detail-label">Customer Type</div>
              <div className="detail-value">{customer.customer_type}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{formatDate(customer.date_of_birth)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Employment Type</div>
              <div className="detail-value">{customer.employment_type || '-'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Annual Income</div>
              <div className="detail-value">{formatCurrency(customer.annual_income)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">PAN Number</div>
              <div className="detail-value">{customer.pan_number || '-'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Credit Score</div>
              <div className="detail-value">{customer.credit_score || '-'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDate(customer.created_at)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{formatDate(customer.updated_at)}</div>
            </div>
          </div>

          {customer.address && (
            <div className="detail-item" style={{ marginTop: '20px' }}>
              <div className="detail-label">Address</div>
              <div className="detail-value">{customer.address}</div>
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Customer Type *</label>
                  <select
                    className="form-select"
                    value={form.customer_type}
                    onChange={(e) => setForm({ ...form, customer_type: e.target.value as any })}
                    required
                  >
                    {CUSTOMER_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth || ''}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value || null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address || ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value || null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.annual_income ?? ''}
                    onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Employment Type</label>
                  <select
                    className="form-select"
                    value={form.employment_type || ''}
                    onChange={(e) => setForm({ ...form, employment_type: (e.target.value as any) || null })}
                  >
                    <option value="">Select...</option>
                    {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">PAN Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.pan_number || ''}
                    onChange={(e) => setForm({ ...form, pan_number: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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