import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, list_loans } from '../api-client';
import type { CustomerResponse, CustomerUpdate, LoanResponse } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
function formatCurrency(n: number | null): string {
  if (n === null) return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CustomerUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [cust, loanRes] = await Promise.all([get_customer(id), list_loans({ customer_id: id, page_size: 100 })]);
      setCustomer(cust);
      setLoans(loanRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleEdit = () => {
    if (!customer) return;
    setForm({ full_name: customer.full_name, email: customer.email, phone: customer.phone, address: customer.address, city: customer.city || undefined, state: customer.state || undefined, pincode: customer.pincode || undefined, employment_type: customer.employment_type || undefined, annual_income: customer.annual_income || undefined, kyc_status: customer.kyc_status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await update_customer(id, form);
      setToast('Customer updated successfully');
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!customer) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{customer.full_name}</h1>
          <p className="detail-subtitle">{customer.customer_number}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{customer.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{customer.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{customer.date_of_birth}</div></div>
          <div className="detail-item"><div className="detail-label">PAN Number</div><div className="detail-value">{customer.pan_number}</div></div>
          <div className="detail-item"><div className="detail-label">Aadhaar Number</div><div className="detail-value">{customer.aadhaar_number || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">KYC Status</div><div className="detail-value"><span className={`pill pill-${customer.kyc_status}`}>{customer.kyc_status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Credit Score</div><div className="detail-value">{customer.credit_score ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Employment</div><div className="detail-value">{customer.employment_type?.replace('_', ' ') || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Annual Income</div><div className="detail-value">{formatCurrency(customer.annual_income)}</div></div>
        </div>
        <div className="detail-grid" style={{ marginTop: '1rem' }}>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Address</div><div className="detail-value">{customer.address}{customer.city ? `, ${customer.city}` : ''}{customer.state ? `, ${customer.state}` : ''}{customer.pincode ? ` - ${customer.pincode}` : ''}</div></div>
        </div>
        <h3 className="section-title">Associated Loans ({loans.length})</h3>
        {loans.length === 0 ? <p style={{ color: 'var(--gray-500)' }}>No loans found for this customer.</p> : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Loan #</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Outstanding</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id} className="clickable" onClick={() => navigate(`/loans/${loan.id}`)}>
                  <td><span className="link">{loan.loan_number}</span></td>
                  <td><span className={`pill pill-${loan.loan_type}`}>{loan.loan_type}</span></td>
                  <td>{formatCurrency(loan.loan_amount)}</td>
                  <td><span className={`pill pill-${loan.status}`}>{loan.status.replace('_', ' ')}</span></td>
                  <td>{formatCurrency(loan.outstanding_balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input type="text" className="form-input" value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="tel" className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">KYC Status</label>
                    <select className="form-select" value={form.kyc_status || ''} onChange={(e) => setForm({ ...form, kyc_status: e.target.value as CustomerUpdate['kyc_status'] })}>
                      {KYC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input type="text" className="form-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input type="text" className="form-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input type="text" className="form-input" value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select className="form-select" value={form.employment_type || ''} onChange={(e) => setForm({ ...form, employment_type: e.target.value as CustomerUpdate['employment_type'] || undefined })}>
                      <option value="">Select...</option>
                      {EMPLOYMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input type="number" className="form-input" min={0} value={form.annual_income || ''} onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}