import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_customer, update_customer } from '../api-client'
import type { CustomerResponse, CustomerRequest } from '../types'

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<CustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    ssn: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    employer: '',
    job_title: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      try {
        const data = await get_customer(id);
        setCustomer(data);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handleEdit = () => {
    if (!customer) return;
    setForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      ssn: customer.ssn,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      zip_code: customer.zip_code,
      employer: customer.employer,
      job_title: customer.job_title,
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    try {
      const updated = await update_customer(customer.id, form);
      setCustomer(updated);
      setShowEditModal(false);
      setToast('Customer updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getInitials = (customer: CustomerResponse) => {
    return (customer.first_name.charAt(0) + customer.last_name.charAt(0)).toUpperCase();
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="page">
        <div className="empty-state">
          <p>Customer not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="avatar" style={{ width: '48px', height: '48px', fontSize: '1rem' }}>
            {getInitials(customer)}
          </div>
          {customer.full_name}
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            <div>
              <strong>First Name:</strong> {customer.first_name}
            </div>
            <div>
              <strong>Last Name:</strong> {customer.last_name}
            </div>
            <div>
              <strong>Email:</strong> {customer.email}
            </div>
            <div>
              <strong>Phone:</strong> {customer.phone}
            </div>
            <div>
              <strong>Date of Birth:</strong> {customer.date_of_birth}
            </div>
            <div>
              <strong>SSN:</strong> {customer.ssn}
            </div>
            <div>
              <strong>Address:</strong> {customer.address || 'N/A'}
            </div>
            <div>
              <strong>City:</strong> {customer.city || 'N/A'}
            </div>
            <div>
              <strong>State:</strong> {customer.state || 'N/A'}
            </div>
            <div>
              <strong>ZIP Code:</strong> {customer.zip_code || 'N/A'}
            </div>
            <div>
              <strong>Employer:</strong> {customer.employer || 'N/A'}
            </div>
            <div>
              <strong>Job Title:</strong> {customer.job_title || 'N/A'}
            </div>
            <div>
              <strong>Created:</strong> {new Date(customer.created_at).toLocaleString()}
            </div>
            <div>
              <strong>Updated:</strong> {new Date(customer.updated_at).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={50}
                  value={form.first_name}
                  onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={50}
                  value={form.last_name}
                  onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input 
                  type="email" 
                  className="form-input" 
                  required
                  maxLength={100}
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input 
                  type="tel" 
                  className="form-input" 
                  required
                  maxLength={15}
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input 
                  type="date" 
                  className="form-input" 
                  required
                  value={form.date_of_birth}
                  onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">SSN *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={11}
                  value={form.ssn}
                  onChange={(e) => setForm(prev => ({ ...prev, ssn: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={200}
                  value={form.address}
                  onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={50}
                  value={form.city}
                  onChange={(e) => setForm(prev => ({ ...prev, city: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={2}
                  value={form.state}
                  onChange={(e) => setForm(prev => ({ ...prev, state: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">ZIP Code</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={10}
                  value={form.zip_code}
                  onChange={(e) => setForm(prev => ({ ...prev, zip_code: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employer</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={100}
                  value={form.employer}
                  onChange={(e) => setForm(prev => ({ ...prev, employer: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={100}
                  value={form.job_title}
                  onChange={(e) => setForm(prev => ({ ...prev, job_title: e.target.value }))}
                />
              </div>
              <div className="form-actions">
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
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}