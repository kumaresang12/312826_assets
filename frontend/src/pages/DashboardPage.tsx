import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_customers, create_customer, create_loan_application } from '../api-client';
import type { DashboardStatsResponse, CustomerCreateRequest, LoanApplicationCreateRequest, CustomerResponse } from '../types';
import { EMPLOYMENT_TYPE_OPTIONS, LOAN_TYPE_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [customerForm, setCustomerForm] = useState<CustomerCreateRequest>({
    full_name: '', email: '', phone_number: '', date_of_birth: ''
  });
  const [loanForm, setLoanForm] = useState<LoanApplicationCreateRequest>({
    customer_id: '', loan_type: 'PERSONAL', requested_amount: 0, tenure_months: 12, purpose: ''
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const res = await list_customers({ kyc_status: 'VERIFIED', page_size: 100 });
        setCustomers(res.items);
      } catch {}
    };
    if (showLoanModal) loadCustomers();
  }, [showLoanModal]);
  const formatCurrency = (val: number) => '₹' + val.toLocaleString('en-IN');
  const handleCreateCustomer = async () => {
    setSaving(true);
    try {
      const created = await create_customer(customerForm);
      setShowCustomerModal(false);
      setCustomerForm({ full_name: '', email: '', phone_number: '', date_of_birth: '' });
      navigate(`/customers/${created.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateLoan = async () => {
    setSaving(true);
    try {
      const created = await create_loan_application(loanForm);
      setShowLoanModal(false);
      setLoanForm({ customer_id: '', loan_type: 'PERSONAL', requested_amount: 0, tenure_months: 12, purpose: '' });
      navigate(`/loan-applications/${created.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (!stats) return <div className="empty-state"><p>Failed to load dashboard</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="quick-actions">
          <button className="btn btn-primary" onClick={() => setShowCustomerModal(true)}>+ New Customer</button>
          <button className="btn btn-success" onClick={() => setShowLoanModal(true)}>+ New Application</button>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/customers')}>
          <h3>Total Customers</h3>
          <div className="value">{stats.total_customers}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/customers?kyc_status=PENDING')}>
          <h3>Pending KYC</h3>
          <div className="value">{stats.customers_pending_kyc}</div>
        </div>
        <div className="stat-card success">
          <h3>Verified Customers</h3>
          <div className="value">{stats.customers_verified}</div>
        </div>
        <div className="stat-card primary" onClick={() => navigate('/loan-applications')}>
          <h3>Total Applications</h3>
          <div className="value">{stats.total_loan_applications}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/loan-applications?status=UNDER_REVIEW')}>
          <h3>Pending Review</h3>
          <div className="value">{stats.applications_pending_review}</div>
        </div>
        <div className="stat-card success">
          <h3>Approved</h3>
          <div className="value">{stats.applications_approved}</div>
        </div>
        <div className="stat-card danger">
          <h3>Rejected</h3>
          <div className="value">{stats.applications_rejected}</div>
        </div>
        <div className="stat-card primary" onClick={() => navigate('/documents')}>
          <h3>Total Documents</h3>
          <div className="value">{stats.total_documents}</div>
        </div>
        <div className="stat-card warning">
          <h3>Docs Pending Verification</h3>
          <div className="value">{stats.documents_pending_verification}</div>
        </div>
        <div className="stat-card success">
          <h3>Total Disbursed</h3>
          <div className="value">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
      </div>
      {showCustomerModal && (
        <div className="modal-overlay" onClick={() => setShowCustomerModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Customer</h2>
              <button className="modal-close" onClick={() => setShowCustomerModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">Full Name</label>
                <input value={customerForm.full_name} onChange={e => setCustomerForm({ ...customerForm, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Email</label>
                <input type="email" value={customerForm.email} onChange={e => setCustomerForm({ ...customerForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Phone Number</label>
                <input value={customerForm.phone_number} onChange={e => setCustomerForm({ ...customerForm, phone_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Date of Birth</label>
                <input type="date" value={customerForm.date_of_birth} onChange={e => setCustomerForm({ ...customerForm, date_of_birth: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Employment Type</label>
                <select value={customerForm.employment_type || ''} onChange={e => setCustomerForm({ ...customerForm, employment_type: e.target.value as any || undefined })}>
                  <option value="">Select...</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Annual Income</label>
                <input type="number" value={customerForm.annual_income || ''} onChange={e => setCustomerForm({ ...customerForm, annual_income: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCustomerModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateCustomer} disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showLoanModal && (
        <div className="modal-overlay" onClick={() => setShowLoanModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Loan Application</h2>
              <button className="modal-close" onClick={() => setShowLoanModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">Customer</label>
                <select value={loanForm.customer_id} onChange={e => setLoanForm({ ...loanForm, customer_id: e.target.value })}>
                  <option value="">Select customer...</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="required">Loan Type</label>
                <select value={loanForm.loan_type} onChange={e => setLoanForm({ ...loanForm, loan_type: e.target.value as any })}>
                  {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="required">Requested Amount</label>
                <input type="number" value={loanForm.requested_amount || ''} onChange={e => setLoanForm({ ...loanForm, requested_amount: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="required">Tenure (months)</label>
                <input type="number" value={loanForm.tenure_months} onChange={e => setLoanForm({ ...loanForm, tenure_months: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="required">Purpose</label>
                <textarea value={loanForm.purpose} onChange={e => setLoanForm({ ...loanForm, purpose: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowLoanModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateLoan} disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}