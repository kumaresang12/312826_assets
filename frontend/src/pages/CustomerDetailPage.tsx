import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, resend_welcome_messages, list_countries } from '../api-client';
import type { CustomerProfileResponse, CustomerUpdateRequest, CustomerStatus, CountryItem } from '../types';
import { CUSTOMER_STATUS_OPTIONS } from '../types';

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [cust, ctry] = await Promise.all([get_customer(id), list_countries()]);
        setCustomer(cust);
        setCountries(ctry.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleEdit = () => {
    if (!customer) return;
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      address_line_1: customer.address_line_1 || '',
      city: customer.city || '',
      postal_code: customer.postal_code || '',
      country: customer.country || '',
      status: customer.status
    });
    setEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!customer) return;
    setSaving(true);
    try {
      const updated = await update_customer(customer.id, editForm);
      setCustomer(updated);
      setEditModal(false);
      showToast('Customer updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleResendWelcome = async () => {
    if (!customer) return;
    setResending(true);
    try {
      const res = await resend_welcome_messages(customer.id);
      showToast(res.message || 'Welcome messages sent');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setResending(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const getStatusClass = (status: CustomerStatus) => {
    if (status === 'Active') return 'status-active';
    if (status === 'Inactive') return 'status-inactive';
    return 'status-locked';
  };

  const getCountryName = (code: string | undefined) => {
    if (!code) return '-';
    const country = countries.find(c => c.code === code);
    return country ? country.name : code;
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }

  if (error || !customer) {
    return (
      <div className="card">
        <p className="form-error">{error || 'Customer not found'}</p>
        <button className="btn btn-secondary" onClick={() => navigate('/customers')}>Back to Customers</button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <p className="page-subtitle">{customer.customer_id}</p>
      </div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 style={{ margin: 0 }}>{customer.first_name} {customer.last_name}</h2>
            <span className={`status-pill ${getStatusClass(customer.status)}`} style={{ marginTop: '0.5rem', display: 'inline-block' }}>
              {customer.status}
            </span>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Customer ID</div>
            <div className="detail-value">{customer.customer_id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Profile Reference</div>
            <div className="detail-value">{customer.profile_reference || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{customer.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Mobile</div>
            <div className="detail-value">{customer.mobile_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Date of Birth</div>
            <div className="detail-value">{customer.date_of_birth || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">{customer.address_line_1 || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">City</div>
            <div className="detail-value">{customer.city || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Postal Code</div>
            <div className="detail-value">{customer.postal_code || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Country</div>
            <div className="detail-value">{getCountryName(customer.country)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email Verified</div>
            <div className="detail-value">{customer.email_verified ? '✓ Yes' : '✗ No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">SMS Verified</div>
            <div className="detail-value">{customer.sms_verified ? '✓ Yes' : '✗ No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">ID Generation</div>
            <div className="detail-value">{customer.id_generation_method || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Welcome Email Sent</div>
            <div className="detail-value">{customer.welcome_email_sent ? '✓ Yes' : '✗ No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Welcome SMS Sent</div>
            <div className="detail-value">{customer.welcome_sms_sent ? '✓ Yes' : '✗ No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Onboarded At</div>
            <div className="detail-value">{customer.onboarded_at ? new Date(customer.onboarded_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(customer.created_at).toLocaleString()}</div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          <button className="btn btn-secondary" onClick={handleResendWelcome} disabled={resending}>
            {resending ? 'Sending...' : 'Resend Welcome'}
          </button>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.address_line_1 || ''}
                  onChange={e => setEditForm(prev => ({ ...prev, address_line_1: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.city || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.postal_code || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, postal_code: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <select
                    className="form-select"
                    value={editForm.country || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, country: e.target.value }))}
                  >
                    <option value="">Select country</option>
                    {countries.map(c => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, status: e.target.value as CustomerStatus }))}
                  >
                    {CUSTOMER_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}