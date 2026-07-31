import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { create_application, update_application, get_application, submit_application } from '../api-client';
import type { ApplicationCreate, ApplicationUpdate, LoanPurpose, EmploymentType, AccountType } from '../types';
import { LOAN_PURPOSE_OPTIONS, EMPLOYMENT_TYPE_OPTIONS, ACCOUNT_TYPE_OPTIONS } from '../types';
const TENURE_OPTIONS = [12, 18, 24, 36, 48, 60];
const STATE_OPTIONS = ['Andhra Pradesh', 'Karnataka', 'Maharashtra', 'Tamil Nadu', 'Telangana', 'Kerala', 'Gujarat', 'Rajasthan', 'Uttar Pradesh', 'West Bengal', 'Delhi', 'Other'];
const STEPS = ['Loan Details', 'Identity', 'Employment', 'Income', 'Banking'];
export default function SubmitPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const [currentStep, setCurrentStep] = useState(0);
  const [applicationId, setApplicationId] = useState<string | null>(editId);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [completionPct, setCompletionPct] = useState(0);
  const [form, setForm] = useState<ApplicationCreate>({
    requested_amount: 100000,
    tenure_months: 24,
    loan_purpose: 'other',
    pan_number: '',
    aadhaar_last_four: '',
    full_name: '',
    date_of_birth: '',
    mobile_number: '',
    email: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    employment_type: 'salaried',
    employer_name: '',
    designation: '',
    employment_tenure_months: 0,
    gross_monthly_income: 0,
    net_monthly_income: 0,
    existing_emi_amount: 0,
    credit_card_obligations: 0,
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    account_type: 'savings'
  });
  useEffect(() => {
    if (editId) {
      const loadApp = async () => {
        setLoading(true);
        try {
          const app = await get_application(editId);
          setForm({
            requested_amount: app.requested_amount,
            tenure_months: app.tenure_months,
            loan_purpose: app.loan_purpose as LoanPurpose,
            pan_number: app.pan_number || '',
            full_name: app.full_name || '',
            email: app.email || '',
            mobile_number: app.mobile_number || '',
            employment_type: (app.employment_type as EmploymentType) || 'salaried',
            gross_monthly_income: app.gross_monthly_income || 0,
            net_monthly_income: app.net_monthly_income || 0,
            existing_emi_amount: app.existing_emi_amount || 0
          });
          setCompletionPct(app.completion_percentage);
        } catch (e) { setToast((e as Error).message); }
        finally { setLoading(false); }
      };
      loadApp();
    }
  }, [editId]);
  const handleChange = (field: keyof ApplicationCreate, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };
  const saveStep = async () => {
    setSaving(true);
    try {
      if (!applicationId) {
        const res = await create_application(form);
        setApplicationId(res.id);
        setCompletionPct(res.completion_percentage);
      } else {
        const res = await update_application(applicationId, form as ApplicationUpdate);
        setCompletionPct(res.completion_percentage);
      }
      return true;
    } catch (e) { setToast((e as Error).message); return false; }
    finally { setSaving(false); }
  };
  const handleNext = async () => {
    const ok = await saveStep();
    if (ok && currentStep < STEPS.length - 1) setCurrentStep(currentStep + 1);
  };
  const handlePrev = () => { if (currentStep > 0) setCurrentStep(currentStep - 1); };
  const handleSaveDraft = async () => {
    const ok = await saveStep();
    if (ok) setToast('Draft saved successfully!');
  };
  const handleSubmit = async () => {
    const ok = await saveStep();
    if (ok && applicationId) {
      setSaving(true);
      try {
        await submit_application(applicationId);
        navigate(`/applications/${applicationId}`);
      } catch (e) { setToast((e as Error).message); }
      finally { setSaving(false); }
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{editId ? 'Edit Application' : 'New Loan Application'}</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/applications')}>Cancel</button>
      </div>
      <div className="card">
        <div className="step-indicators">
          {STEPS.map((step, idx) => (
            <div key={step} className={`step-indicator ${idx === currentStep ? 'active' : ''} ${idx < currentStep ? 'completed' : ''}`}>
              <div className="step-number">{idx < currentStep ? '✓' : idx + 1}</div>
              <span className="step-label">{step}</span>
            </div>
          ))}
        </div>
        <div className="progress-bar">
          {STEPS.map((_, idx) => <div key={idx} className={`progress-step ${idx < currentStep ? 'completed' : ''} ${idx === currentStep ? 'active' : ''}`} />)}
        </div>
        {currentStep === 0 && (
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Requested Amount <span className="required">*</span></label>
              <input className="input" type="number" min={50000} max={2000000} value={form.requested_amount} onChange={e => handleChange('requested_amount', Number(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Tenure <span className="required">*</span></label>
              <select className="select" value={form.tenure_months} onChange={e => handleChange('tenure_months', Number(e.target.value))}>
                {TENURE_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
              </select>
            </div>
            <div className="form-group full-width">
              <label className="form-label">Loan Purpose <span className="required">*</span></label>
              <select className="select" value={form.loan_purpose} onChange={e => handleChange('loan_purpose', e.target.value)}>
                {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
          </div>
        )}
        {currentStep === 1 && (
          <div className="form-grid">
            <div className="form-group"><label className="form-label">PAN Number <span className="required">*</span></label><input className="input" value={form.pan_number || ''} onChange={e => handleChange('pan_number', e.target.value.toUpperCase())} maxLength={10} placeholder="ABCDE1234F" /></div>
            <div className="form-group"><label className="form-label">Aadhaar Last 4 Digits <span className="required">*</span></label><input className="input" value={form.aadhaar_last_four || ''} onChange={e => handleChange('aadhaar_last_four', e.target.value)} maxLength={4} /></div>
            <div className="form-group"><label className="form-label">Full Name <span className="required">*</span></label><input className="input" value={form.full_name || ''} onChange={e => handleChange('full_name', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Date of Birth <span className="required">*</span></label><input className="input" type="date" value={form.date_of_birth || ''} onChange={e => handleChange('date_of_birth', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Mobile Number <span className="required">*</span></label><input className="input" value={form.mobile_number || ''} onChange={e => handleChange('mobile_number', e.target.value)} maxLength={10} /></div>
            <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input className="input" type="email" value={form.email || ''} onChange={e => handleChange('email', e.target.value)} /></div>
            <div className="form-group full-width"><label className="form-label">Address Line 1 <span className="required">*</span></label><input className="input" value={form.address_line1 || ''} onChange={e => handleChange('address_line1', e.target.value)} /></div>
            <div className="form-group full-width"><label className="form-label">Address Line 2</label><input className="input" value={form.address_line2 || ''} onChange={e => handleChange('address_line2', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">City <span className="required">*</span></label><input className="input" value={form.city || ''} onChange={e => handleChange('city', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">State <span className="required">*</span></label><select className="select" value={form.state || ''} onChange={e => handleChange('state', e.target.value)}><option value="">Select State</option>{STATE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Pincode <span className="required">*</span></label><input className="input" value={form.pincode || ''} onChange={e => handleChange('pincode', e.target.value)} maxLength={6} /></div>
          </div>
        )}
        {currentStep === 2 && (
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Employment Type <span className="required">*</span></label><select className="select" value={form.employment_type || 'salaried'} onChange={e => handleChange('employment_type', e.target.value)}>{EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Employer Name <span className="required">*</span></label><input className="input" value={form.employer_name || ''} onChange={e => handleChange('employer_name', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Designation <span className="required">*</span></label><input className="input" value={form.designation || ''} onChange={e => handleChange('designation', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Employment Tenure (months) <span className="required">*</span></label><input className="input" type="number" min={0} value={form.employment_tenure_months || 0} onChange={e => handleChange('employment_tenure_months', Number(e.target.value))} /></div>
          </div>
        )}
        {currentStep === 3 && (
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Gross Monthly Income <span className="required">*</span></label><input className="input" type="number" min={0} value={form.gross_monthly_income || 0} onChange={e => handleChange('gross_monthly_income', Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Net Monthly Income <span className="required">*</span></label><input className="input" type="number" min={0} value={form.net_monthly_income || 0} onChange={e => handleChange('net_monthly_income', Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Existing EMI Amount</label><input className="input" type="number" min={0} value={form.existing_emi_amount || 0} onChange={e => handleChange('existing_emi_amount', Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Credit Card Obligations</label><input className="input" type="number" min={0} value={form.credit_card_obligations || 0} onChange={e => handleChange('credit_card_obligations', Number(e.target.value))} /></div>
          </div>
        )}
        {currentStep === 4 && (
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Bank Name <span className="required">*</span></label><input className="input" value={form.bank_name || ''} onChange={e => handleChange('bank_name', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Account Number <span className="required">*</span></label><input className="input" value={form.account_number || ''} onChange={e => handleChange('account_number', e.target.value)} /></div>
            <div className="form-group"><label className="form-label">IFSC Code <span className="required">*</span></label><input className="input" value={form.ifsc_code || ''} onChange={e => handleChange('ifsc_code', e.target.value.toUpperCase())} maxLength={11} /></div>
            <div className="form-group"><label className="form-label">Account Type <span className="required">*</span></label><select className="select" value={form.account_type || 'savings'} onChange={e => handleChange('account_type', e.target.value)}>{ACCOUNT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--gray-200)' }}>
          <div><button className="btn btn-secondary" onClick={handlePrev} disabled={currentStep === 0 || saving}>Previous</button></div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={handleSaveDraft} disabled={saving}>{saving ? 'Saving...' : 'Save Draft'}</button>
            {currentStep < STEPS.length - 1 ? (
              <button className="btn btn-primary" onClick={handleNext} disabled={saving}>{saving ? 'Saving...' : 'Next'}</button>
            ) : (
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Submitting...' : 'Submit Application'}</button>
            )}
          </div>
        </div>
        {completionPct > 0 && <p style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--gray-500)' }}>Completion: {completionPct}%</p>}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}