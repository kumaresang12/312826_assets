import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, withdraw_application } from '../api-client';
import type { ApplicationResponse, ApplicationStatus } from '../types';
function formatCurrency(amount: number): string { return '₹' + amount.toLocaleString('en-IN'); }
function formatDate(dateStr: string | null): string { if (!dateStr) return '-'; return new Date(dateStr).toLocaleDateString('en-IN'); }
function getStatusPill(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = { draft: 'pill-gray', submitted: 'pill-blue', document_verification: 'pill-yellow', credit_check: 'pill-yellow', underwriting: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', withdrawn: 'pill-gray' };
  return map[status] || 'pill-gray';
}
function getDecisionPill(decision: string | null): string {
  if (!decision) return '';
  const map: Record<string, string> = { auto_approved: 'pill-green', referred: 'pill-yellow', auto_rejected: 'pill-red' };
  return map[decision] || 'pill-gray';
}
export default function WithdrawPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { const res = await get_application(id); setApp(res); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleWithdraw = async () => {
    if (!id || !window.confirm('Are you sure you want to withdraw this application?')) return;
    setWithdrawing(true);
    try { const res = await withdraw_application(id); setApp(res); setToast('Application withdrawn'); }
    catch (e) { setToast((e as Error).message); }
    finally { setWithdrawing(false); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card"><div className="error-text">{error}</div></div>;
  if (!app) return <div className="card"><div className="empty-state">Application not found</div></div>;
  const canEdit = app.status === 'draft';
  const canWithdraw = ['draft', 'submitted', 'document_verification', 'credit_check', 'underwriting'].includes(app.status);
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/applications')}>← Back</button>
          <h1 className="page-title">Application {app.reference_number}</h1>
          <span className={`pill ${getStatusPill(app.status)}`}>{app.status.replace(/_/g, ' ')}</span>
        </div>
        <div className="actions">
          {canEdit && <button className="btn btn-secondary" onClick={() => navigate(`/applications/new?edit=${app.id}`)}>Edit</button>}
          {canWithdraw && <button className="btn btn-danger" onClick={handleWithdraw} disabled={withdrawing}>{withdrawing ? 'Withdrawing...' : 'Withdraw'}</button>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="section-title">Loan Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Requested Amount</span><span className="detail-value">{formatCurrency(app.requested_amount)}</span></div>
          <div className="detail-item"><span className="detail-label">Approved Amount</span><span className="detail-value">{app.approved_amount ? formatCurrency(app.approved_amount) : '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Tenure</span><span className="detail-value">{app.tenure_months} months</span></div>
          <div className="detail-item"><span className="detail-label">Interest Rate</span><span className="detail-value">{app.interest_rate ? `${app.interest_rate}%` : '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Purpose</span><span className="detail-value">{app.loan_purpose.replace(/_/g, ' ')}</span></div>
          <div className="detail-item"><span className="detail-label">Decision</span><span className="detail-value">{app.decision ? <span className={`pill ${getDecisionPill(app.decision)}`}>{app.decision.replace(/_/g, ' ')}</span> : '-'}</span></div>
        </div>
        {app.rejection_reason && <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--danger-light)', borderRadius: 'var(--radius)', color: 'var(--danger)' }}><strong>Rejection Reason:</strong> {app.rejection_reason}</div>}
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="section-title">Personal Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Full Name</span><span className="detail-value">{app.full_name || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">PAN Number</span><span className="detail-value">{app.pan_number || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{app.email || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Mobile</span><span className="detail-value">{app.mobile_number || '-'}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="section-title">Financial Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Employment Type</span><span className="detail-value">{app.employment_type?.replace(/_/g, ' ') || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Gross Monthly Income</span><span className="detail-value">{formatCurrency(app.gross_monthly_income)}</span></div>
          <div className="detail-item"><span className="detail-label">Net Monthly Income</span><span className="detail-value">{formatCurrency(app.net_monthly_income)}</span></div>
          <div className="detail-item"><span className="detail-label">Existing EMI</span><span className="detail-value">{formatCurrency(app.existing_emi_amount)}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 className="section-title">Timeline</h3>
        <div className="detail-grid">
          <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{formatDate(app.created_at)}</span></div>
          <div className="detail-item"><span className="detail-label">Submitted</span><span className="detail-value">{formatDate(app.submitted_at)}</span></div>
          <div className="detail-item"><span className="detail-label">Last Updated</span><span className="detail-value">{formatDate(app.updated_at)}</span></div>
          <div className="detail-item"><span className="detail-label">Completion</span><span className="detail-value">{app.completion_percentage}%</span></div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate(`/applications/${app.id}/documents`)}>View Documents</button>
        {['credit_check', 'underwriting', 'approved', 'rejected'].includes(app.status) && (
          <button className="btn btn-secondary" onClick={() => navigate(`/applications/${app.id}/credit-check`)}>View Credit Check</button>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}