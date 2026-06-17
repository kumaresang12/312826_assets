import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_borrower, update_borrower, list_loan_applications, create_loan_application } from '../api-client';
import type { BorrowerResponse, BorrowerUpdate, LoanApplicationResponse, LoanApplicationCreate, BorrowerStatus, EmploymentStatus, LoanType } from '../types';
import { BORROWER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS, LOAN_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US');
}
function getStatusPill(status: string) {
  const map: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', blacklisted: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
}
function getLoanStatusPill(status: string) {
  const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple', closed: 'pill-gray' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
export default function BorrowerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [borrower, setBorrower] = useState<BorrowerResponse | null>(null);
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAppModal, setShowAppModal] = useState(false);
  const [form, setForm] = useState<BorrowerUpdate>({});
  const [appForm, setAppForm] = useState<LoanApplicationCreate>({ borrower_id: '', loan_type: 'personal', requested_amount: 10000, requested_term_months: 24, purpose: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [b, apps] = await Promise.all([
          get_borrower(id),
          list_loan_applications({ borrower_id: id })
        ]);
        setBorrower(b);
        setApplications(apps.items);
        setForm({
          first_name: b.first_name, last_name: b.last_name, email: b.email, phone: b.phone,
          annual_income: b.annual_income, employment_status: b.employment_status,
          employer_name: b.employer_name, address_line1: b.address_line1, address_line2: b.address_line2,
          city: b.city, state: b.state, zip_code: b.zip_code, status: b.status
        });
        setAppForm(f => ({ ...f, borrower_id: b.id }));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSaveEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_borrower(id, form);
      setBorrower(updated);
      setShowEditModal(false);
      setToast({ msg: 'Borrower updated', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleCreateApp = async () => {
    setSaving(true);
    try {
      await create_loan_application(appForm);
      setShowAppModal(false);
      setToast({ msg: 'Application created', type: 'success' });
      const apps = await list_loan_applications({ borrower_id: id });
      setApplications(apps.items);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const appColumns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'loan_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'requested_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'requested_term_months', header: 'Term', render: v => `${v} months` },
    { key: 'status', header: 'Status', render: v => getLoanStatusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!borrower) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/borrowers')} style={{ marginBottom: 12 }}>← Back</button>
          <h1 className="page-title">{borrower.first_name} {borrower.last_name}</h1>
          <div style={{ marginTop: 8 }}>{getStatusPill(borrower.status)}</div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-success" onClick={() => setShowAppModal(true)}>+ New Application</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="section-title" style={{ marginTop: 0 }}>Personal Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{borrower.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{borrower.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(borrower.date_of_birth)}</div></div>
          <div className="detail-item"><div className="detail-label">SSN Last 4</div><div className="detail-value">****{borrower.ssn_last_four}</div></div>
        </div>
        <h3 className="section-title">Address</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{borrower.address_line1}{borrower.address_line2 && `, ${borrower.address_line2}`}</div></div>
          <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{borrower.city}</div></div>
          <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{borrower.state}</div></div>
          <div className="detail-item"><div className="detail-label">Zip Code</div><div className="detail-value">{borrower.zip_code}</div></div>
        </div>
        <h3 className="section-title">Financial Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Annual Income</div><div className="detail-value">{formatCurrency(borrower.annual_income)}</div></div>
          <div className="detail-item"><div className="detail-label">Employment Status</div><div className="detail-value" style={{ textTransform: 'capitalize' }}>{borrower.employment_status.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Employer</div><div className="detail-value">{borrower.employer_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Credit Score</div><div className="detail-value">{borrower.credit_score ?? '-'}</div></div>
        </div>
      </div>
      <h2 className="section-title">Loan Applications</h2>
      <DataTable data={applications} columns={appColumns} onRowClick={r => navigate(`/loan-applications/${r.id}`)} />
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Borrower</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input type="number" className="form-input" value={form.annual_income || 0} onChange={e => setForm(f => ({ ...f, annual_income: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select className="form-select" value={form.employment_status || 'employed'} onChange={e => setForm(f => ({ ...f, employment_status: e.target.value as EmploymentStatus }))}>
                    {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'active'} onChange={e => setForm(f => ({ ...f, status: e.target.value as BorrowerStatus }))}>
                  {BORROWER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAppModal && (
        <div className="modal-overlay" onClick={() => setShowAppModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Loan Application</h2>
              <button className="modal-close" onClick={() => setShowAppModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Loan Type</label>
                <select className="form-select" value={appForm.loan_type} onChange={e => setAppForm(f => ({ ...f, loan_type: e.target.value as LoanType }))}>
                  {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Requested Amount</label>
                  <input type="number" className="form-input" value={appForm.requested_amount} onChange={e => setAppForm(f => ({ ...f, requested_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Term (months)</label>
                  <input type="number" className="form-input" value={appForm.requested_term_months} onChange={e => setAppForm(f => ({ ...f, requested_term_months: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Purpose</label>
                <textarea className="form-textarea" value={appForm.purpose} onChange={e => setAppForm(f => ({ ...f, purpose: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Description</label>
                <input className="form-input" value={appForm.collateral_description || ''} onChange={e => setAppForm(f => ({ ...f, collateral_description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Value</label>
                <input type="number" className="form-input" value={appForm.collateral_value || ''} onChange={e => setAppForm(f => ({ ...f, collateral_value: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAppModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateApp} disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}