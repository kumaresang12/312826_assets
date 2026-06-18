import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, submit_decision } from '../api-client';
import type { ApplicationResponse, DecisionCreate, Decision, DeclineReason } from '../types';
import { DECLINE_REASON_OPTIONS } from '../types';
export default function DecisionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [form, setForm] = useState<DecisionCreate>({ decision: 'approved', decline_reason: null, underwriter_notes: null });
  useEffect(() => {
    const load = async () => {
      try { const a = await get_application(id!); setApp(a); }
      catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSubmit = async () => {
    if (form.decision === 'declined' && !form.decline_reason) {
      setToast({ type: 'error', message: 'Please select a decline reason' });
      return;
    }
    setSubmitting(true);
    try {
      await submit_decision(id!, form);
      setToast({ type: 'success', message: 'Decision submitted' });
      setTimeout(() => navigate(`/applications/${id}`), 1000);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!app) return <div className="empty-state"><p>Application not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${id}`)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="page-title">Decision for {app.application_number}</h1>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
            <p><strong>{app.first_name} {app.last_name}</strong></p>
            <p>Loan Amount: ${app.loan_amount.toLocaleString()} | Credit Score: {app.credit_score ?? '—'} | DTI: {app.dti_ratio !== null ? `${(app.dti_ratio * 100).toFixed(1)}%` : '—'}</p>
          </div>
          <div className="form-group">
            <label className="required">Decision</label>
            <div className="radio-group">
              <label className="radio-item">
                <input type="radio" name="decision" checked={form.decision === 'approved'} onChange={() => setForm({ ...form, decision: 'approved' as Decision, decline_reason: null })} />
                Approve
              </label>
              <label className="radio-item">
                <input type="radio" name="decision" checked={form.decision === 'declined'} onChange={() => setForm({ ...form, decision: 'declined' as Decision })} />
                Decline
              </label>
            </div>
          </div>
          {form.decision === 'declined' && (
            <div className="form-group">
              <label className="required">Decline Reason</label>
              <select className="select" value={form.decline_reason ?? ''} onChange={e => setForm({ ...form, decline_reason: (e.target.value as DeclineReason) || null })}>
                <option value="">Select reason...</option>
                {DECLINE_REASON_OPTIONS.map(r => <option key={r} value={r}>{r.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}</option>)}
              </select>
            </div>
          )}
          <div className="form-group">
            <label>Underwriter Notes</label>
            <textarea className="input" rows={4} value={form.underwriter_notes ?? ''} onChange={e => setForm({ ...form, underwriter_notes: e.target.value || null })} placeholder="Optional notes..." />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/applications/${id}`)}>Cancel</button>
            <button className={`btn ${form.decision === 'approved' ? 'btn-success' : 'btn-danger'}`} onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : form.decision === 'approved' ? 'Approve Application' : 'Decline Application'}
            </button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}