import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, list_loan_applications } from '../api-client';
import type { Customer, CustomerUpdate, LoanApplication, EmploymentType, CustomerStatus } from '../types';
import { EMPLOYMENT_TYPE_OPTIONS, CUSTOMER_STATUS_OPTIONS } from '../types';
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<CustomerUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [cust, apps] = await Promise.all([
          get_customer(id),
          list_loan_applications({ customer_id: id }),
        ]);
        setCustomer(cust);
        setApplications(apps.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEditModal = () => {
    if (!customer) return;
    setForm({
      full_name: customer.full_name, phone: customer.phone, address: customer.address,
      city: customer.city, state: customer.state, pincode: customer.pincode,
      employment_type: customer.employment_type, monthly_income: customer.monthly_income, status: customer.status,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_customer(id, form);
      setCustomer(updated);
      setShowModal(false);
      setToast('Customer updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Customer Details</h1></div>
        <div className="card"><div className="card-body"><div className="loading-skeleton" style={{ height: 200 }}></div></div></div>
      </div>
    );
  }
  if (!customer) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Customer Not Found</h1></div>
        <button className="btn btn-secondary" onClick={() => navigate('/customers')}>Back to Customers</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/customers')}>Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <span className="card-title">{customer.full_name}</span>
          <span className={`pill pill-${customer.status}`}>{customer.status}</span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{customer.email}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{customer.phone}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(customer.date_of_birth)}</div></div>
            <div className="detail-item"><div className="detail-label">PAN Number</div><div className="detail-value">{customer.pan_number}</div></div>
            <div className="detail-item"><div className="detail-label">Employment Type</div><div className="detail-value">{customer.employment_type.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="detail-label">Monthly Income</div><div className="detail-value">{formatCurrency(customer.monthly_income)}</div></div>
            <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{customer.address}</div></div>
            <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{customer.city}</div></div>
            <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{customer.state}</div></div>
            <div className="detail-item"><div className="detail-label">Pincode</div><div className="detail-value">{customer.pincode}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(customer.created_at)}</div></div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">Loan Applications ({applications.length})</span></div>
        <div className="card-body">
          {applications.length === 0 ? (
            <div className="empty-state"><p className="empty-state-text">No loan applications yet.</p></div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Application #</th><th>Amount</th><th>Purpose</th><th>Status</th><th>Created</th><th></th></tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app.id}>
                      <td>{app.application_number}</td>
                      <td>{formatCurrency(app.loan_amount)}</td>
                      <td>{app.purpose.replace('_', ' ')}</td>
                      <td><span className={`pill pill-${app.status}`}>{app.status.replace('_', ' ')}</span></td>
                      <td>{formatDate(app.created_at)}</td>
                      <td><button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${app.id}`)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select className="form-select" value={form.employment_type || ''} onChange={(e) => setForm({ ...form, employment_type: e.target.value as EmploymentType })}>
                      {EMPLOYMENT_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t.replace('_', ' ')}</option>))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as CustomerStatus })}>
                      {CUSTOMER_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Income (₹)</label>
                  <input className="form-input" type="number" min={0} value={form.monthly_income || 0} onChange={(e) => setForm({ ...form, monthly_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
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
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input className="form-input" maxLength={6} value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}