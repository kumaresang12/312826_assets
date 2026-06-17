import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, verify_customer_kyc } from '../api-client';
import type { CustomerResponse, CustomerUpdateRequest, VerifyKycRequest } from '../types';
import { EMPLOYMENT_TYPE_OPTIONS } from '../types';
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showKycModal, setShowKycModal] = useState(false);
  const [form, setForm] = useState<CustomerUpdateRequest>({});
  const [kycForm, setKycForm] = useState<VerifyKycRequest>({ kyc_status: 'verified' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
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
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '-';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };
  const handleEdit = () => {
    if (!customer) return;
    setForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address || undefined,
      city: customer.city || undefined,
      state: customer.state || undefined,
      pincode: customer.pincode || undefined,
      employment_type: customer.employment_type || undefined,
      monthly_income: customer.monthly_income || undefined,
      employer_name: customer.employer_name || undefined
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    setSaving(true);
    try {
      const updated = await update_customer(customer.id, form);
      setCustomer(updated);
      setShowEditModal(false);
      showToast('Customer updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    setSaving(true);
    try {
      const updated = await verify_customer_kyc(customer.id, kycForm);
      setCustomer(updated);
      setShowKycModal(false);
      showToast('KYC status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading customer...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!customer) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer: {customer.full_name}</h1>
      </div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        {customer.kyc_status === 'pending' && (
          <button className="btn btn-success" onClick={() => setShowKycModal(true)}>Verify KYC</button>
        )}
        <button className="btn btn-secondary" onClick={() => navigate(`/loan-applications?customer_id=${customer.id}`)}>View Loans</button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Customer #</span><span className="detail-value">{customer.customer_number}</span></div>
          <div className="detail-row"><span className="detail-label">Full Name</span><span className="detail-value">{customer.full_name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{customer.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{customer.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(customer.date_of_birth)}</span></div>
          <div className="detail-row"><span className="detail-label">PAN</span><span className="detail-value">{customer.pan_number}</span></div>
          <div className="detail-row"><span className="detail-label">Aadhaar</span><span className="detail-value">{customer.aadhaar_number || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Address</h3>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{customer.address || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{customer.city || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{customer.state || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Pincode</span><span className="detail-value">{customer.pincode || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Employment</h3>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{customer.employment_type?.replace('_', ' ') || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Monthly Income</span><span className="detail-value">{formatCurrency(customer.monthly_income)}</span></div>
          <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{customer.employer_name || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Status</h3>
          <div className="detail-row"><span className="detail-label">KYC Status</span><span className="detail-value"><span className={`pill pill-${customer.kyc_status}`}>{customer.kyc_status}</span></span></div>
          <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{customer.credit_score || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(customer.created_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{formatDate(customer.updated_at)}</span></div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" value={form.full_name || ''} onChange={e => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select className="form-select" value={form.employment_type || ''} onChange={e => setForm({ ...form, employment_type: e.target.value as typeof EMPLOYMENT_TYPE_OPTIONS[number] || undefined })}>
                      <option value="">Select...</option>
                      {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-input" value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-input" value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input className="form-input" maxLength={6} value={form.pincode || ''} onChange={e => setForm({ ...form, pincode: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Monthly Income</label>
                    <input className="form-input" type="number" min={0} value={form.monthly_income || ''} onChange={e => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input className="form-input" value={form.employer_name || ''} onChange={e => setForm({ ...form, employer_name: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showKycModal && (
        <div className="modal-overlay" onClick={() => setShowKycModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Verify KYC</h3>
              <button className="modal-close" onClick={() => setShowKycModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleKycSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">KYC Status <span className="required">*</span></label>
                  <select className="form-select" required value={kycForm.kyc_status} onChange={e => setKycForm({ ...kycForm, kyc_status: e.target.value as 'verified' | 'rejected' })}>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                {kycForm.kyc_status === 'rejected' && (
                  <div className="form-group">
                    <label className="form-label">Rejection Reason <span className="required">*</span></label>
                    <textarea className="form-textarea" required value={kycForm.rejection_reason || ''} onChange={e => setKycForm({ ...kycForm, rejection_reason: e.target.value })} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowKycModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}