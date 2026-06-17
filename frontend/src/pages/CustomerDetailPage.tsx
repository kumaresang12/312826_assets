import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, list_loan_applications } from '../api-client';
import type { CustomerResponse, CustomerUpdate, LoanApplicationResponse, KycStatus, EmploymentType } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<CustomerUpdate>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [cust, apps] = await Promise.all([get_customer(id), list_loan_applications({ customer_id: id })]);
        setCustomer(cust);
        setApplications(apps.items);
        setEditForm({ full_name: cust.full_name, email: cust.email, phone: cust.phone, address: cust.address, employment_type: cust.employment_type, annual_income: cust.annual_income, kyc_status: cust.kyc_status });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_customer(id, editForm);
      setCustomer(updated);
      setShowEditModal(false);
      setToast('Customer updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!customer) return <div className="error">Customer not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{customer.full_name}</h1>
          <p className="detail-subtitle">{customer.customer_number}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{customer.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{customer.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(customer.date_of_birth)}</span></div>
          <div className="detail-row"><span className="detail-label">PAN Number</span><span className="detail-value">{customer.pan_number}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{customer.address}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Financial Information</h3>
          <div className="detail-row"><span className="detail-label">Employment Type</span><span className="detail-value">{customer.employment_type?.replace('_', ' ') || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Annual Income</span><span className="detail-value">{customer.annual_income ? formatCurrency(customer.annual_income) : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">KYC Status</span><span className="detail-value"><span className={`pill pill-${customer.kyc_status}`}>{customer.kyc_status}</span></span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(customer.created_at)}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 className="detail-section-title">Loan Applications ({applications.length})</h3>
        {applications.length === 0 ? <p style={{ color: 'var(--gray-500)' }}>No loan applications yet.</p> : (
          <table>
            <thead>
              <tr>
                <th>Application #</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {applications.map(app => (
                <tr key={app.id} onClick={() => navigate(`/applications/${app.id}`)} style={{ cursor: 'pointer' }}>
                  <td>{app.application_number}</td>
                  <td><span className={`pill pill-${app.loan_type}`}>{app.loan_type}</span></td>
                  <td>{formatCurrency(app.requested_amount)}</td>
                  <td><span className={`pill pill-${app.status}`}>{app.status}</span></td>
                  <td>{formatDate(app.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select className="form-select" value={editForm.employment_type || ''} onChange={e => setEditForm(f => ({ ...f, employment_type: e.target.value as EmploymentType || undefined }))}>
                  <option value="">Select...</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input type="number" className="form-input" value={editForm.annual_income || ''} onChange={e => setEditForm(f => ({ ...f, annual_income: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">KYC Status</label>
                <select className="form-select" value={editForm.kyc_status || ''} onChange={e => setEditForm(f => ({ ...f, kyc_status: e.target.value as KycStatus || undefined }))}>
                  <option value="">Select...</option>
                  {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}