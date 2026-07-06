import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, update_customer_status } from '../api-client';
import type { CustomerResponse, CustomerUpdateRequest, CustomerStatus } from '../types';
import { CUSTOMER_STATUS_OPTIONS } from '../types';

function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});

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
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (!customer) return;
    
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone_number: customer.phone_number,
      date_of_birth: customer.date_of_birth || undefined,
      address: customer.address || undefined,
      city: customer.city || undefined,
      state: customer.state || undefined,
      postal_code: customer.postal_code || undefined,
      country: customer.country || undefined
    });
    setEditing(true);
  };

  const handleUpdate = async () => {
    if (!customer) return;
    
    try {
      const updated = await update_customer(customer.id, editForm);
      setCustomer(updated);
      setEditing(false);
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (newStatus: CustomerStatus) => {
    if (!customer) return;
    
    try {
      const updated = await update_customer_status(customer.id, { status: newStatus });
      setCustomer(updated);
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading customer details...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        <button onClick={() => navigate('/customers')} className="btn" style={{ marginTop: '1rem' }}>
          Back to Customers
        </button>
      </div>
    );
  }

  if (!customer) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate(-1)} className="btn">
            Back
          </button>
          <button onClick={handleEdit} className="btn btn-primary">
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '1rem', marginBottom: '2rem' }}>
          <div><strong>Customer ID:</strong></div>
          <div><span className="customer-id">{customer.customer_id}</span></div>
          
          <div><strong>Status:</strong></div>
          <div>
            <select 
              className={`status-badge status-${customer.status}`}
              value={customer.status}
              onChange={(e) => handleStatusChange(e.target.value as CustomerStatus)}
              style={{ border: 'none', background: 'transparent' }}
            >
              {CUSTOMER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          
          <div><strong>First Name:</strong></div>
          <div>{customer.first_name}</div>
          
          <div><strong>Last Name:</strong></div>
          <div>{customer.last_name}</div>
          
          <div><strong>Email:</strong></div>
          <div>{customer.email}</div>
          
          <div><strong>Phone Number:</strong></div>
          <div>{customer.phone_number}</div>
          
          <div><strong>Date of Birth:</strong></div>
          <div>{customer.date_of_birth || 'Not provided'}</div>
          
          <div><strong>Address:</strong></div>
          <div>{customer.address || 'Not provided'}</div>
          
          <div><strong>City:</strong></div>
          <div>{customer.city || 'Not provided'}</div>
          
          <div><strong>State:</strong></div>
          <div>{customer.state || 'Not provided'}</div>
          
          <div><strong>Postal Code:</strong></div>
          <div>{customer.postal_code || 'Not provided'}</div>
          
          <div><strong>Country:</strong></div>
          <div>{customer.country || 'Not provided'}</div>
          
          <div><strong>Verified At:</strong></div>
          <div>{customer.verified_at ? new Date(customer.verified_at).toLocaleString() : 'Not verified'}</div>
          
          <div><strong>Created At:</strong></div>
          <div>{new Date(customer.created_at).toLocaleString()}</div>
          
          <div><strong>Updated At:</strong></div>
          <div>{new Date(customer.updated_at).toLocaleString()}</div>
        </div>
      </div>

      {editing && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button onClick={() => setEditing(false)} className="close-btn">
                ×
              </button>
            </div>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.first_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.last_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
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
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={editForm.phone_number || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.date_of_birth || ''}
                  onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.address || ''}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.city || ''}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">State</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.state || ''}
                  onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.postal_code || ''}
                  onChange={(e) => setEditForm({ ...editForm, postal_code: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Country</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.country || ''}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button onClick={handleUpdate} className="btn btn-primary">
                Update Customer
              </button>
              <button onClick={() => setEditing(false)} className="btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default CustomerDetailPage;