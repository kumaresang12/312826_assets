import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerUpdateRequest } from '../types';
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS, CONTACT_METHOD_OPTIONS } from '../types';
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<CustomerUpdateRequest>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_customer(id);
        setCustomer(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!customer) return;
    setForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      address_line1: customer.address_line1,
      address_line2: customer.address_line2,
      city: customer.city,
      state: customer.state,
      zip_code: customer.zip_code,
      country: customer.country,
      employer_name: customer.employer_name,
      employment_status: customer.employment_status,
      annual_income: customer.annual_income,
      preferred_contact_method: customer.preferred_contact_method,
      status: customer.status
    });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_customer(id, form);
      setCustomer(updated);
      showToast('Customer updated successfully', 'success');
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!customer) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer: {customer.full_name}</h1>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/customers')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Customer #</span><span className="detail-value">{customer.customer_number}</span></div>
          <div className="detail-row"><span className="detail-label">Full Name</span><span className="detail-value">{customer.full_name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{customer.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{customer.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{new Date(customer.date_of_birth).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">SSN (Last 4)</span><span className="detail-value">{customer.ssn_last_four || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${customer.status}`}>{customer.status}</span></span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Address</h3>
          <div className="detail-row"><span className="detail-label">Address Line 1</span><span className="detail-value">{customer.address_line1}</span></div>
          <div className="detail-row"><span className="detail-label">Address Line 2</span><span className="detail-value">{customer.address_line2 || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{customer.city}</span></div>
          <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{customer.state}</span></div>
          <div className="detail-row"><span className="detail-label">Zip Code</span><span className="detail-value">{customer.zip_code}</span></div>
          <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{customer.country}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Employment</h3>
          <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{customer.employer_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Employment Status</span><span className="detail-value">{customer.employment_status?.replace('_', ' ') || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Annual Income</span><span className="detail-value">{customer.annual_income ? `$${customer.annual_income.toLocaleString()}` : '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Preferences & Dates</h3>
          <div className="detail-row"><span className="detail-label">Preferred Contact</span><span className="detail-value">{customer.preferred_contact_method}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(customer.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(customer.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.full_name || ''} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as CustomerUpdateRequest['status'] }))}>
                    {CUSTOMER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input className="form-input" value={form.address_line1 || ''} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input className="form-input" value={form.zip_code || ''} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <input className="form-input" value={form.country || ''} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input className="form-input" value={form.employer_name || ''} onChange={e => setForm(f => ({ ...f, employer_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select className="form-select" value={form.employment_status || ''} onChange={e => setForm(f => ({ ...f, employment_status: e.target.value as CustomerUpdateRequest['employment_status'] }))}>
                    {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input className="form-input" type="number" value={form.annual_income ?? ''} onChange={e => setForm(f => ({ ...f, annual_income: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Contact</label>
                  <select className="form-select" value={form.preferred_contact_method || ''} onChange={e => setForm(f => ({ ...f, preferred_contact_method: e.target.value as CustomerUpdateRequest['preferred_contact_method'] }))}>
                    {CONTACT_METHOD_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}