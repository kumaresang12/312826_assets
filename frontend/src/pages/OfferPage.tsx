import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, generate_offer } from '../api-client';
import type { ApplicationResponse, OfferCreate, LoanTerm } from '../types';
import { LOAN_TERM_OPTIONS } from '../types';
const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export default function OfferPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [form, setForm] = useState<OfferCreate>({ interest_rate: 8.99, loan_term_months: 36, origination_fee: 0 });
  useEffect(() => {
    const load = async () => {
      try { const a = await get_application(id!); setApp(a); setForm(f => ({ ...f, loan_term_months: a.loan_term_months as LoanTerm })); }
      catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const offer = await generate_offer(id!, form);
      setToast({ type: 'success', message: 'Offer generated' });
      setTimeout(() => navigate(`/offers/${offer.id}`), 1000);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setSubmitting(false); }
  };
  const monthlyPayment = app ? ((app.loan_amount * (form.interest_rate / 100 / 12)) / (1 - Math.pow(1 + form.interest_rate / 100 / 12, -form.loan_term_months))).toFixed(2) : '0.00';
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!app) return <div className="empty-state"><p>Application not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${id}`)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="page-title">Generate Offer for {app.application_number}</h1>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
            <p><strong>{app.first_name} {app.last_name}</strong></p>
            <p>Requested: {formatCurrency(app.loan_amount)} for {app.loan_term_months} months</p>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="required">Interest Rate (%)</label>
              <input className="input" type="number" step="0.01" min={0} max={36} value={form.interest_rate} onChange={e => setForm({ ...form, interest_rate: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="required">Term (months)</label>
              <select className="select" value={form.loan_term_months} onChange={e => setForm({ ...form, loan_term_months: Number(e.target.value) as LoanTerm })}>
                {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Origination Fee ($)</label>
            <input className="input" type="number" step="0.01" min={0} value={form.origination_fee ?? 0} onChange={e => setForm({ ...form, origination_fee: Number(e.target.value) })} />
          </div>
          <div style={{ padding: '1rem', background: 'var(--primary-light)', borderRadius: 'var(--radius)', marginBottom: '1.5rem' }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Estimated Monthly Payment</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary)' }}>${monthlyPayment}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/applications/${id}`)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Generating...' : 'Generate Offer'}</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}