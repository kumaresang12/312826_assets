import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_application, submit_application } from '../api-client';
import type { ApplicationCreate, EmploymentStatus, LoanPurpose, LoanTerm } from '../types';
import { EMPLOYMENT_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';

const initialForm: ApplicationCreate = {
  first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn: '',
  address_street: '', address_city: '', address_state: '', address_zip: '',
  employment_status: 'employed', employer_name: null, job_title: null, years_employed: null,
  annual_income: 0, monthly_expenses: null, loan_amount: 1000, loan_purpose: 'debt_consolidation', loan_term_months: 12
};

export default function NewApplicationPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<ApplicationCreate>(initialForm);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const steps = [
    { num: 1, label: 'Personal' },
    { num: 2, label: 'Address' },
    { num: 3, label: 'Employment' },
    { num: 4, label: 'Loan' }
  ];

  const validateStep = (s: number) => {
    if (s === 1) return form.first_name && form.last_name && form.email && form.phone && form.date_of_birth && form.ssn;
    if (s === 2) return form.address_street && form.address_city && form.address_state && form.address_zip;
    if (s === 3) return form.employment_status && form.annual_income > 0;
    if (s === 4) return form.loan_amount >= 1000 && form.loan_purpose && form.loan_term_months;
    return true;
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const app = await create_application(form);
      setToast('Draft saved');
      navigate(`/applications/${app.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const app = await create_application(form);
      await submit_application(app.id);
      setToast('Application submitted');
      navigate('/applications');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">New Loan Application</h1>
      </div>

      <div className="steps">
        {steps.map((s, i) => (
          <div key={s.num} style={{ display: 'flex', alignItems: 'center' }}>
            <div className={`step ${step === s.num ? 'active' : step > s.num ? 'completed' : ''}`}>
              <div className="step-number">{step > s.num ? '✓' : s.num}</div>
              <span className="step-label">{s.label}</span>
            </div>
            {i < steps.length - 1 && <div className="step-divider" />}
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          {step === 1 && (
            <>
              <h3 style={{ marginBottom: '1rem' }}>Personal Information</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">SSN</label>
                  <input className="form-input" value={form.ssn} onChange={e => setForm(f => ({ ...f, ssn: e.target.value }))} placeholder="XXX-XX-XXXX" maxLength={11} />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3 style={{ marginBottom: '1rem' }}>Address</h3>
              <div className="form-group">
                <label className="form-label required">Street Address</label>
                <input className="form-input" value={form.address_street} onChange={e => setForm(f => ({ ...f, address_street: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">City</label>
                  <input className="form-input" value={form.address_city} onChange={e => setForm(f => ({ ...f, address_city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">State</label>
                  <input className="form-input" value={form.address_state} onChange={e => setForm(f => ({ ...f, address_state: e.target.value.toUpperCase() }))} maxLength={2} placeholder="CA" />
                </div>
              </div>
              <div className="form-group" style={{ maxWidth: '200px' }}>
                <label className="form-label required">ZIP Code</label>
                <input className="form-input" value={form.address_zip} onChange={e => setForm(f => ({ ...f, address_zip: e.target.value }))} />
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h3 style={{ marginBottom: '1rem' }}>Employment Information</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Employment Status</label>
                  <select className="form-input" value={form.employment_status} onChange={e => setForm(f => ({ ...f, employment_status: e.target.value as EmploymentStatus }))}>
                    {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Annual Income</label>
                  <input className="form-input" type="number" value={form.annual_income || ''} onChange={e => setForm(f => ({ ...f, annual_income: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input className="form-input" value={form.employer_name || ''} onChange={e => setForm(f => ({ ...f, employer_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Job Title</label>
                  <input className="form-input" value={form.job_title || ''} onChange={e => setForm(f => ({ ...f, job_title: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Years Employed</label>
                  <input className="form-input" type="number" value={form.years_employed ?? ''} onChange={e => setForm(f => ({ ...f, years_employed: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Expenses</label>
                  <input className="form-input" type="number" value={form.monthly_expenses ?? ''} onChange={e => setForm(f => ({ ...f, monthly_expenses: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h3 style={{ marginBottom: '1rem' }}>Loan Details</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Loan Amount ($1,000 - $100,000)</label>
                  <input className="form-input" type="number" min={1000} max={100000} value={form.loan_amount || ''} onChange={e => setForm(f => ({ ...f, loan_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Loan Purpose</label>
                  <select className="form-input" value={form.loan_purpose} onChange={e => setForm(f => ({ ...f, loan_purpose: e.target.value as LoanPurpose }))}>
                    {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group" style={{ maxWidth: '200px' }}>
                <label className="form-label required">Loan Term</label>
                <select className="form-input" value={form.loan_term_months} onChange={e => setForm(f => ({ ...f, loan_term_months: Number(e.target.value) as LoanTerm }))}>
                  {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                </select>
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
            <div>
              {step > 1 && <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>← Previous</button>}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-secondary" onClick={handleSaveDraft} disabled={saving}>Save Draft</button>
              {step < 4 ? (
                <button className="btn btn-primary" onClick={() => setStep(s => s + 1)} disabled={!validateStep(step)}>Next →</button>
              ) : (
                <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !validateStep(4)}>
                  {saving ? 'Submitting...' : 'Submit Application'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}