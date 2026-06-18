import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, verify_application, update_application } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, VerificationResponse, LoanPurpose, LoanTerm } from '../types';
import { LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';
const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
const formatPurpose = (p: string) => p.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
export default function VerifyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<VerificationResponse | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      try { const a = await get_application(id!); setApp(a); setEditForm({ first_name: a.first_name, last_name: a.last_name, email: a.email, phone: a.phone, street_address: a.street_address, city: a.city, state: a.state, zip_code: a.zip_code, employer_name: a.employer_name, job_title: a.job_title, annual_income: a.annual_income, loan_amount: a.loan_amount, loan_purpose: a.loan_purpose as LoanPurpose, loan_term_months: a.loan_term_months as LoanTerm, underwriter_notes: a.underwriter_notes }); }
      catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleVerify = async () => {
    setVerifying(true);
    try {
      const v = await verify_application(id!);
      setVerification(v);
      const a = await get_application(id!);
      setApp(a);
      setToast({ type: 'success', message: 'Verification completed' });
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setVerifying(false); }
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const a = await update_application(id!, editForm);
      setApp(a);
      setShowEdit(false);
      setToast({ type: 'success', message: 'Application updated' });
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!app) return <div className="empty-state"><p>Application not found</p></div>;
  const canVerify = ['submitted', 'under_review'].includes(app.status);
  const canDecide = app.verification_status === 'passed' || app.verification_status === 'manual_review';
  const canOffer = app.status === 'approved';
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/applications')} style={{ marginBottom: '0.5rem' }}>
            ← Back to Applications
          </button>
          <h1 className="page-title">Application {app.application_number}</h1>
        </div>
        <span className={`status-pill status-${app.status}`}>{app.status.replace('_', ' ')}</span>
      </div>
      <div className="action-bar">
        <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>Edit</button>
        {canVerify && <button className="btn btn-primary" onClick={handleVerify} disabled={verifying}>{verifying ? 'Verifying...' : 'Run Verification'}</button>}
        {canDecide && <button className="btn btn-success" onClick={() => navigate(`/applications/${id}/decision`)}>Make Decision</button>}
        {canOffer && <button className="btn btn-primary" onClick={() => navigate(`/applications/${id}/offer`)}>Generate Offer</button>}
      </div>
      {verification && (
        <div className={`verification-result ${verification.verification_status}`}>
          <strong>Verification Result:</strong> {verification.verification_status.replace('_', ' ')}
          <p>{verification.verification_message}</p>
          {verification.credit_score && <p>Credit Score: {verification.credit_score}</p>}
          {verification.dti_ratio !== null && <p>DTI Ratio: {(verification.dti_ratio * 100).toFixed(1)}%</p>}
        </div>
      )}
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Personal Information</h3>
          <div className="detail-item"><span className="detail-label">Name</span><span className="detail-value">{app.first_name} {app.last_name}</span></div>
          <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{app.email}</span></div>
          <div className="detail-item"><span className="detail-label">Phone</span><span className="detail-value">{app.phone}</span></div>
          <div className="detail-item"><span className="detail-label">DOB</span><span className="detail-value">{formatDate(app.date_of_birth)}</span></div>
          <div className="detail-item"><span className="detail-label">SSN Last 4</span><span className="detail-value">***{app.ssn_last_four}</span></div>
        </div>
        <div className="detail-section">
          <h3>Address</h3>
          <div className="detail-item"><span className="detail-label">Street</span><span className="detail-value">{app.street_address}</span></div>
          <div className="detail-item"><span className="detail-label">City</span><span className="detail-value">{app.city}</span></div>
          <div className="detail-item"><span className="detail-label">State</span><span className="detail-value">{app.state}</span></div>
          <div className="detail-item"><span className="detail-label">ZIP</span><span className="detail-value">{app.zip_code}</span></div>
        </div>
        <div className="detail-section">
          <h3>Employment</h3>
          <div className="detail-item"><span className="detail-label">Employer</span><span className="detail-value">{app.employer_name}</span></div>
          <div className="detail-item"><span className="detail-label">Title</span><span className="detail-value">{app.job_title}</span></div>
          <div className="detail-item"><span className="detail-label">Start Date</span><span className="detail-value">{app.employment_start_date ? formatDate(app.employment_start_date) : '—'}</span></div>
          <div className="detail-item"><span className="detail-label">Annual Income</span><span className="detail-value">{formatCurrency(app.annual_income)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Loan Details</h3>
          <div className="detail-item"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(app.loan_amount)}</span></div>
          <div className="detail-item"><span className="detail-label">Purpose</span><span className="detail-value">{formatPurpose(app.loan_purpose)}</span></div>
          <div className="detail-item"><span className="detail-label">Term</span><span className="detail-value">{app.loan_term_months} months</span></div>
        </div>
        <div className="detail-section">
          <h3>Verification & Decision</h3>
          <div className="detail-item"><span className="detail-label">Verification</span><span className="detail-value">{app.verification_status ? <span className={`status-pill status-${app.verification_status}`}>{app.verification_status.replace('_', ' ')}</span> : '—'}</span></div>
          <div className="detail-item"><span className="detail-label">Credit Score</span><span className="detail-value">{app.credit_score ?? '—'}</span></div>
          <div className="detail-item"><span className="detail-label">DTI Ratio</span><span className="detail-value">{app.dti_ratio !== null ? `${(app.dti_ratio * 100).toFixed(1)}%` : '—'}</span></div>
          <div className="detail-item"><span className="detail-label">Decision</span><span className="detail-value">{app.decision ? <span className={`status-pill status-${app.decision}`}>{app.decision}</span> : '—'}</span></div>
          {app.decline_reason && <div className="detail-item"><span className="detail-label">Decline Reason</span><span className="detail-value">{app.decline_reason.replace('_', ' ')}</span></div>}
        </div>
        <div className="detail-section">
          <h3>Meta</h3>
          <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{formatDateTime(app.created_at)}</span></div>
          <div className="detail-item"><span className="detail-label">Updated</span><span className="detail-value">{formatDateTime(app.updated_at)}</span></div>
          {app.underwriter_notes && <div className="detail-item"><span className="detail-label">Notes</span><span className="detail-value">{app.underwriter_notes}</span></div>}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name</label><input className="input" value={editForm.first_name ?? ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label>Last Name</label><input className="input" value={editForm.last_name ?? ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Email</label><input className="input" type="email" value={editForm.email ?? ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
                <div className="form-group"><label>Phone</label><input className="input" value={editForm.phone ?? ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Street Address</label><input className="input" value={editForm.street_address ?? ''} onChange={e => setEditForm({ ...editForm, street_address: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>City</label><input className="input" value={editForm.city ?? ''} onChange={e => setEditForm({ ...editForm, city: e.target.value })} /></div>
                <div className="form-group"><label>State</label><input className="input" maxLength={2} value={editForm.state ?? ''} onChange={e => setEditForm({ ...editForm, state: e.target.value.toUpperCase() })} /></div>
                <div className="form-group"><label>ZIP</label><input className="input" value={editForm.zip_code ?? ''} onChange={e => setEditForm({ ...editForm, zip_code: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Employer</label><input className="input" value={editForm.employer_name ?? ''} onChange={e => setEditForm({ ...editForm, employer_name: e.target.value })} /></div>
                <div className="form-group"><label>Job Title</label><input className="input" value={editForm.job_title ?? ''} onChange={e => setEditForm({ ...editForm, job_title: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Annual Income</label><input className="input" type="number" value={editForm.annual_income ?? 0} onChange={e => setEditForm({ ...editForm, annual_income: Number(e.target.value) })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Loan Amount</label><input className="input" type="number" min={1000} max={50000} value={editForm.loan_amount ?? 0} onChange={e => setEditForm({ ...editForm, loan_amount: Number(e.target.value) })} /></div>
                <div className="form-group">
                  <label>Purpose</label>
                  <select className="select" value={editForm.loan_purpose ?? ''} onChange={e => setEditForm({ ...editForm, loan_purpose: e.target.value as LoanPurpose })}>
                    {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{formatPurpose(p)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Term</label>
                  <select className="select" value={editForm.loan_term_months ?? 36} onChange={e => setEditForm({ ...editForm, loan_term_months: Number(e.target.value) as LoanTerm })}>
                    {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group"><label>Underwriter Notes</label><textarea className="input" value={editForm.underwriter_notes ?? ''} onChange={e => setEditForm({ ...editForm, underwriter_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}