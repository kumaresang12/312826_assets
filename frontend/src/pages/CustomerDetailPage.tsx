import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer } from '../api-client';
import type { CustomerResponse, UpdateCustomerRequest } from '../types';
import { ACCOUNT_TIER_OPTIONS } from '../types';

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<UpdateCustomerRequest | null>(null);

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
      const response = await get_customer(id);
      setCustomer(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || !editForm || !id) return;

    try {
      const updatedCustomer = await update_customer(id, editForm);
      setCustomer(updatedCustomer);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = () => {
    if (!customer) return;
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      account_tier: customer.account_tier
    });
    setShowEditModal(true);
  };

  if (loading) {
    return <div className="loading">Loading customer...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!customer) {
    return <div className="error">Customer not found</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div className="card-title">{customer.name}</div>
          <div className="actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>
              Back
            </button>
            <button className="btn btn-primary" onClick={openEditModal}>
              Edit
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Name</div>
              <div className="detail-value">{customer.name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Email</div>
              <div className="detail-value">{customer.email}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{customer.phone || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Company</div>
              <div className="detail-value">{customer.company}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Account Tier</div>
              <div className="detail-value">
                <span className={`badge badge-${customer.account_tier}`}>{customer.account_tier}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Total Tickets</div>
              <div className="detail-value">{customer.total_tickets}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Open Tickets</div>
              <div className="detail-value">{customer.open_tickets}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(customer.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(customer.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Edit Customer</div>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditCustomer}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.company || ''}
                    onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Account Tier</label>
                  <select
                    className="form-select"
                    value={editForm.account_tier || ''}
                    onChange={(e) => setEditForm({ ...editForm, account_tier: e.target.value as UpdateCustomerRequest['account_tier'] })}
                  >
                    {ACCOUNT_TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}