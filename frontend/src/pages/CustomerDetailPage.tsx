import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerUpdate } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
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
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!customer) return;
    setForm({ full_name: customer.full_name, email: customer.email, phone: customer.phone, address: customer.address || undefined, city: customer.city || undefined, state: customer.state || undefined, pincode: customer.pincode || undefined, annual_income: customer.annual_income || undefined, employment_type: customer.employment_type || undefined, kyc_status: customer.kyc_status });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_customer(id, form);
      setCustomer(updated);
      setShowModal(false);
      setToast('Customer updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const formatCurrency = (amount: number | null) => amount ? `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-';
  const getKycPillClass = (status: string) => {
    switch (status) { case 'verified': return 'pill pill-green'; case 'rejected': return 'pill pill-red'; default: return 'pill pill-yellow'; }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!customer) return <div className="error-message">Customer not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Customer Number</div><div className="detail-value">{customer.customer_number}</div></div>
          <div className="detail-item"><div className="detail-label">Full Name</div><div className="detail-value">{customer.full_name}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{customer.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{customer.phone}</div></div>
          <div className="detail-item"><div className="detail-label">PAN Number</div><div className="detail-value">{customer.pan_number}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(customer.date_of_birth)}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{customer.address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{customer.city || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{customer.state || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Pincode</div><div className="detail-value">{customer.pincode || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Annual Income</div><div className="detail-value">{formatCurrency(customer.annual_income)}</div></div>
          <div className="detail-item"><div className="detail-label">Employment Type</div><div className="detail-value">{customer.employment_type?.replace('_', ' ') || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">KYC Status</div><div className="detail-value"><span className={getKycPillClass(customer.kyc_status)}>{customer.kyc_status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(customer.created_at)}</div></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input className="form-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Pincode</label>
                <input className="form-input" value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input type="number" className="form-input" value={form.annual_income || ''} onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select className="form-select" value={form.employment_type || ''} onChange={(e) => setForm({ ...form, employment_type: e.target.value as typeof EMPLOYMENT_TYPE_OPTIONS[number] || undefined })}>
                  <option value="">Select...</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">KYC Status</label>
                <select className="form-select" value={form.kyc_status || ''} onChange={(e) => setForm({ ...form, kyc_status: e.target.value as typeof KYC_STATUS_OPTIONS[number] })}>
                  {KYC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}