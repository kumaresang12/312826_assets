import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_customer, update_customer, list_loan_applications } from '../api-client';
import type { CustomerResponse, CustomerUpdate, LoanApplicationResponse, CustomerStatus, EmploymentStatus } from '../types';
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';
const CustomerDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [loans, setLoans] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState<CustomerUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const c = await get_customer(id);
      setCustomer(c);
      const loanRes = await list_loan_applications({ customer_id: id });
      setLoans(loanRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!customer) return;
    setEditFormData({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      address_line1: customer.address_line1 || '',
      address_line2: customer.address_line2 || '',
      city: customer.city || '',
      state: customer.state || '',
      zip_code: customer.zip_code || '',
      annual_income: customer.annual_income,
      employment_status: customer.employment_status,
      employer_name: customer.employer_name || '',
      status: customer.status
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_customer(id, editFormData);
      setToast({ message: 'Customer updated successfully', type: 'success' });
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const statusPill = (status: CustomerStatus) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!customer) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h2 className="page-title">{customer.full_name}</h2>
          {statusPill(customer.status)}
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Customer</button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Customer #</span><span className="detail-value">{customer.customer_number}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{customer.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{customer.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(customer.date_of_birth)}</span></div>
          <div className="detail-row"><span className="detail-label">SSN Last 4</span><span className="detail-value">***{customer.ssn_last_four}</span></div>
          {customer.credit_score && <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{customer.credit_score}</span></div>}
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Address</h3>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{customer.address_line1}</span></div>
          {customer.address_line2 && <div className="detail-row"><span className="detail-label">Address Line 2</span><span className="detail-value">{customer.address_line2}</span></div>}
          <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{customer.city}</span></div>
          <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{customer.state}</span></div>
          <div className="detail-row"><span className="detail-label">Zip Code</span><span className="detail-value">{customer.zip_code}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Employment & Income</h3>
          <div className="detail-row"><span className="detail-label">Employment Status</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{customer.employment_status.replace('_', ' ')}</span></div>
          {customer.employer_name && <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{customer.employer_name}</span></div>}
          <div className="detail-row"><span className="detail-label">Annual Income</span><span className="detail-value">{formatCurrency(customer.annual_income)}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Account Info</h3>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(customer.created_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{formatDate(customer.updated_at)}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Loan Applications ({loans.length})</h3>
        </div>
        {loans.length === 0 ? (
          <p style={{ color: 'var(--gray-500)', padding: '1rem 0' }}>No loan applications</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Application #</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/loan-applications/${loan.id}`)}>
                  <td>{loan.application_number}</td>
                  <td style={{ textTransform: 'capitalize' }}>{loan.loan_type}</td>
                  <td>{formatCurrency(loan.requested_amount)}</td>
                  <td><span className={`pill ${loan.status === 'approved' || loan.status === 'disbursed' ? 'pill-green' : loan.status === 'rejected' ? 'pill-red' : loan.status === 'draft' ? 'pill-gray' : 'pill-blue'}`}>{loan.status}</span></td>
                  <td>{formatDate(loan.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name <span className="required">*</span></label>
                <input className="form-input" value={editFormData.full_name || ''} onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={editFormData.email || ''} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={editFormData.phone || ''} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={editFormData.address_line1 || ''} onChange={(e) => setEditFormData({ ...editFormData, address_line1: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={editFormData.address_line2 || ''} onChange={(e) => setEditFormData({ ...editFormData, address_line2: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={editFormData.city || ''} onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={editFormData.state || ''} onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Zip Code</label>
                <input className="form-input" value={editFormData.zip_code || ''} onChange={(e) => setEditFormData({ ...editFormData, zip_code: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input className="form-input" type="number" value={editFormData.annual_income || 0} onChange={(e) => setEditFormData({ ...editFormData, annual_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select className="form-input" value={editFormData.employment_status || ''} onChange={(e) => setEditFormData({ ...editFormData, employment_status: e.target.value as EmploymentStatus })}>
                    {EMPLOYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Employer Name</label>
                <input className="form-input" value={editFormData.employer_name || ''} onChange={(e) => setEditFormData({ ...editFormData, employer_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editFormData.status || ''} onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as CustomerStatus })}>
                  {CUSTOMER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default CustomerDetailPage;