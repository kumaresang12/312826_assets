import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, submit_loan_application, update_loan_application } from '../api-client';
import type { LoanApplicationDetailResponse, LoanApplicationUpdateRequest } from '../types';
import { LOAN_PURPOSE_OPTIONS } from '../types';
export default function SubmitPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<LoanApplicationUpdateRequest>({});
  const load = async () => {
    if (!applicationId) return;
    setLoading(true);
    try {
      const a = await get_loan_application(applicationId);
      setApp(a);
      setForm({ requested_amount: a.requested_amount, tenure_months: a.tenure_months, purpose: a.purpose as LoanApplicationUpdateRequest['purpose'] });
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [applicationId]);
  const handleSubmit = async () => {
    if (!applicationId) return;
    setSubmitting(true);
    try {
      await submit_loan_application(applicationId);
      setToast('Application submitted successfully');
      load();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!applicationId) return;
    try {
      await update_loan_application(applicationId, form);
      setEditing(false);
      setToast('Application updated');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!app) return <div className="card"><p>Application not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '8px' }}>← Back</button>
          <h1 className="page-title">Application {app.application_number}</h1>
          <p className="page-subtitle">{app.customer.full_name}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {app.status === 'DRAFT' && <button className="btn btn-secondary" onClick={() => setEditing(!editing)}>{editing ? 'Cancel Edit' : 'Edit'}</button>}
          {app.status === 'DRAFT' && <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Application'}</button>}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Application Details</h3></div>
          {editing ? (
            <div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Amount</label><input className="form-input" type="number" value={form.requested_amount} onChange={e => setForm({ ...form, requested_amount: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Tenure</label><input className="form-input" type="number" value={form.tenure_months} onChange={e => setForm({ ...form, tenure_months: Number(e.target.value) })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Purpose</label><select className="form-select" value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value as LoanApplicationUpdateRequest['purpose'] })}>{LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-actions"><button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button></div>
            </div>
          ) : (
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value amount-large">{formatCurrency(app.requested_amount)}</div></div>
              <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value amount">{app.approved_amount ? formatCurrency(app.approved_amount) : '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Tenure</div><div className="detail-value">{app.tenure_months} months</div></div>
              <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{app.interest_rate ? `${app.interest_rate}%` : '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Calculated EMI</div><div className="detail-value amount">{app.calculated_emi ? formatCurrency(app.calculated_emi) : '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{app.purpose}</div></div>
              <div className="detail-item"><div className="detail-label">Channel</div><div className="detail-value">{app.channel}</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`badge ${app.status === 'APPROVED' ? 'badge-success' : app.status === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>{app.status}</span></div></div>
            </div>
          )}
          {app.rejection_reason && <div style={{ marginTop: '20px', padding: '12px', background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-sm)' }}><strong>Rejection Reason:</strong> {app.rejection_reason}</div>}
        </div>
        <div>
          <div className="card" style={{ marginBottom: '24px' }}>
            <div className="card-header"><h3 className="card-title">Customer</h3></div>
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{app.customer.full_name}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{app.customer.email}</div></div>
            <div className="detail-item"><div className="detail-label">KYC</div><div className="detail-value"><span className={`badge ${app.customer.kyc_status === 'VERIFIED' ? 'badge-success' : 'badge-warning'}`}>{app.customer.kyc_status}</span></div></div>
          </div>
          {app.risk_assessment && (
            <div className="card" style={{ marginBottom: '24px' }}>
              <div className="card-header"><h3 className="card-title">Risk Assessment</h3></div>
              <div className="detail-item"><div className="detail-label">Score</div><div className="detail-value">{app.risk_assessment.risk_score}</div></div>
              <div className="detail-item"><div className="detail-label">Grade</div><div className="detail-value"><span className="badge badge-info">{app.risk_assessment.risk_grade}</span></div></div>
              <div className="detail-item"><div className="detail-label">Recommendation</div><div className="detail-value"><span className={`badge ${app.risk_assessment.recommendation === 'APPROVE' ? 'badge-success' : app.risk_assessment.recommendation === 'REJECT' ? 'badge-danger' : 'badge-warning'}`}>{app.risk_assessment.recommendation}</span></div></div>
            </div>
          )}
          {app.approval_workflow && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Approval</h3></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className="badge badge-info">{app.approval_workflow.status}</span></div></div>
              <div className="detail-item"><div className="detail-label">Current Level</div><div className="detail-value">{app.approval_workflow.current_level}</div></div>
            </div>
          )}
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}