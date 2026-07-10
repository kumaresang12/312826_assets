import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerRequest } from '../types';

function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<CustomerRequest | null>(null);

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
      const response = await get_customer(id);
      setCustomer(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || !editForm) return;
    try {
      const updated = await update_customer(customer.id, editForm);
      setCustomer(updated);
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
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      ssn: '',
      address_line1: customer.address_line1,
      address_line2: customer.address_line2,
      city: customer.city,
      state: customer.state,
      zip_code: customer.zip_code
    });
    setShowEditModal(true);
  };

  if (loading) {
    return <div className="loading">Loading customer...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!customer) {
    return <div className="error">Customer not found</div>;
  }

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-outline" onClick={openEditModal}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Customer #{customer.customer_number}</h2>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{customer.first_name} {customer.last_name}</div>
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
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{new Date(customer.date_of_birth).toLocaleDateString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">SSN</div>
              <div className="detail-value">{customer.ssn_masked || 'Not provided'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">KYC Status</div>
              <div className="detail-value">
                <span className={`pill pill-${customer.kyc_status}`}>
                  {customer.kyc_status}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Address</div>
              <div className="detail-value">
                {[
                  customer.address_line1,
                  customer.address_line2,
                  customer.city && customer.state && customer.zip_code
                    ? `${customer.city}, ${customer.state} ${customer.zip_code}`
                    : null
                ].filter(Boolean).join(', ') || 'Not provided'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(customer.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(customer.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    First Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={editForm.first_name}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, first_name: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Last Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={editForm.last_name}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, last_name: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Email <span className="form-required">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-input"
                    maxLength={100}
                    value={editForm.email}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, email: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Phone <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={20}
                    value={editForm.phone}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, phone: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Date of Birth <span className="form-required">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.date_of_birth}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, date_of_birth: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SSN</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={11}
                    placeholder="XXX-XX-XXXX"
                    value={editForm.ssn || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, ssn: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={100}
                    value={editForm.address_line1 || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, address_line1: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={100}
                    value={editForm.address_line2 || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, address_line2: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={editForm.city || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, city: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={2}
                    placeholder="CA"
                    value={editForm.state || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, state: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={10}
                    value={editForm.zip_code || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, zip_code: e.target.value }) : null)}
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

export default CustomerDetailPage;