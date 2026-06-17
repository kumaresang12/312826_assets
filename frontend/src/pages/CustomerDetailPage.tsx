import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, list_loan_applications } from '../api-client';
import type { CustomerResponse, CustomerUpdate, LoanApplicationResponse } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN');
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
const kycPillClass = (s: string) => s === 'verified' ? 'pill-green' : s === 'rejected' ? 'pill-red' : 'pill-yellow';
const statusPillClass = (s: string) => {
  const m: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-teal', closed: 'pill-gray' };
  return m[s] || 'pill-gray';
};
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loans, setLoans] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CustomerUpdate>({});
  const [saving, setSaving] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [c, l] = await Promise.all([get_customer(id), list_loan_applications({ customer_id: id })]);
        setCustomer(c);
        setLoans(l.items);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!customer) return;
    setForm({ first_name: customer.first_name, last_name: customer.last_name, email: customer.email, phone: customer.phone, address: customer.address, city: customer.city, state: customer.state, pincode: customer.pincode, employment_type: customer.employment_type, monthly_income: customer.monthly_income, kyc_status: customer.kyc_status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_customer(id, form);
      setCustomer(updated);
      setModalOpen(false);
      showToast('Customer updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const loanColumns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'loan_type', header: 'Type', render: (v) => <span className="pill pill-blue">{v as string}</span> },
    { key: 'requested_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as string)}`}>{v as string}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!customer) return <div className="card"><p>Customer not found</p></div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/customers')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Back to Customers
      </button>
      <div className="page-header">
        <h1 className="page-title">{customer.first_name} {customer.last_name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Customer #</div><div className="detail-value">{customer.customer_number}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{customer.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{customer.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(customer.date_of_birth)}</div></div>
          <div className="detail-item"><div className="detail-label">PAN Number</div><div className="detail-value">{customer.pan_number}</div></div>
          <div className="detail-item"><div className="detail-label">KYC Status</div><div className="detail-value"><span className={`pill ${kycPillClass(customer.kyc_status)}`}>{customer.kyc_status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{customer.address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{customer.city || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{customer.state || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Pincode</div><div className="detail-value">{customer.pincode || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Employment Type</div><div className="detail-value">{customer.employment_type?.replace('_', ' ') || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Monthly Income</div><div className="detail-value">{customer.monthly_income ? formatCurrency(customer.monthly_income) : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(customer.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(customer.updated_at)}</div></div>
        </div>
      </div>
      <h3 className="section-title">Loan Applications</h3>
      <div className="card">
        <DataTable data={loans} columns={loanColumns} keyField="id" actions={(row) => (
          <button className="action-btn view" title="View" onClick={() => navigate(`/loan-applications/${row.id}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        )} />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">KYC Status</label>
                <select className="form-input" value={form.kyc_status || ''} onChange={(e) => setForm({ ...form, kyc_status: e.target.value as CustomerUpdate['kyc_status'] })}>
                  {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input className="form-input" value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Type</label>
                  <select className="form-input" value={form.employment_type || ''} onChange={(e) => setForm({ ...form, employment_type: e.target.value as CustomerUpdate['employment_type'] || undefined })}>
                    <option value="">Select...</option>
                    {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Income</label>
                <input className="form-input" type="number" value={form.monthly_income || ''} onChange={(e) => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}