import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerUpdate } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB');
}
function formatCurrency(amount: number | null): string {
  if (amount === null) return '-';
  return '₹' + amount.toLocaleString('en-IN');
}
function getKycPillClass(status: string): string {
  if (status === 'verified') return 'pill pill-green';
  if (status === 'rejected') return 'pill pill-red';
  return 'pill pill-yellow';
}
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CustomerUpdate>({});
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
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!customer) return;
    setForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      employment_type: customer.employment_type,
      monthly_income: customer.monthly_income,
      kyc_status: customer.kyc_status
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_customer(id, form);
      setCustomer(updated);
      setShowModal(false);
      setToast('Customer updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!customer) return null;
  return (
    <div className="detail-page">
      <div className="card">
        <div className="detail-header">
          <div>
            <h2 className="detail-title">{customer.full_name}</h2>
            <p className="detail-subtitle">{customer.email}</p>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/customers')}>← Back</button>
            <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-section">
            <h4>Personal Information</h4>
            <div className="detail-field"><div className="label">Full Name</div><div className="value">{customer.full_name}</div></div>
            <div className="detail-field"><div className="label">Email</div><div className="value">{customer.email}</div></div>
            <div className="detail-field"><div className="label">Phone</div><div className="value">{customer.phone}</div></div>
            <div className="detail-field"><div className="label">Date of Birth</div><div className="value">{formatDate(customer.date_of_birth)}</div></div>
            <div className="detail-field"><div className="label">PAN Number</div><div className="value">{customer.pan_number}</div></div>
            <div className="detail-field"><div className="label">Aadhaar Number</div><div className="value">{customer.aadhaar_number || '-'}</div></div>
          </div>
          <div className="detail-section">
            <h4>Address</h4>
            <div className="detail-field"><div className="label">Address</div><div className="value">{customer.address || '-'}</div></div>
            <div className="detail-field"><div className="label">City</div><div className="value">{customer.city || '-'}</div></div>
            <div className="detail-field"><div className="label">State</div><div className="value">{customer.state || '-'}</div></div>
            <div className="detail-field"><div className="label">Pincode</div><div className="value">{customer.pincode || '-'}</div></div>
          </div>
          <div className="detail-section">
            <h4>Employment & Status</h4>
            <div className="detail-field"><div className="label">Employment Type</div><div className="value">{customer.employment_type?.replace('_', ' ') || '-'}</div></div>
            <div className="detail-field"><div className="label">Monthly Income</div><div className="value">{formatCurrency(customer.monthly_income)}</div></div>
            <div className="detail-field"><div className="label">KYC Status</div><div className="value"><span className={getKycPillClass(customer.kyc_status)}>{customer.kyc_status}</span></div></div>
            <div className="detail-field"><div className="label">Created At</div><div className="value">{formatDate(customer.created_at)}</div></div>
            <div className="detail-field"><div className="label">Updated At</div><div className="value">{formatDate(customer.updated_at)}</div></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Customer</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" className="input" value={form.full_name || ''} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" className="input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phone</label>
                  <input type="text" className="input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>KYC Status</label>
                  <select className="input" value={form.kyc_status || ''} onChange={e => setForm(f => ({ ...f, kyc_status: e.target.value as CustomerUpdate['kyc_status'] }))}>
                    {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Address</label>
                <input type="text" className="input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>City</label>
                  <input type="text" className="input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input type="text" className="input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Pincode</label>
                  <input type="text" className="input" value={form.pincode || ''} onChange={e => setForm(f => ({ ...f, pincode: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label>Employment Type</label>
                  <select className="input" value={form.employment_type || ''} onChange={e => setForm(f => ({ ...f, employment_type: e.target.value as CustomerUpdate['employment_type'] || null }))}>
                    <option value="">Select...</option>
                    {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Monthly Income</label>
                <input type="number" className="input" value={form.monthly_income || ''} onChange={e => setForm(f => ({ ...f, monthly_income: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}