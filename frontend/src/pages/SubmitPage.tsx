import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { create_application } from '../api-client'
import { LOAN_TYPE_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'
import type { ApplicationCreateRequest } from '../types'

export function SubmitPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<ApplicationCreateRequest>({
    loan_type: 'personal',
    amount: 10000,
    purpose: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await create_application(form);
      navigate('/applications');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">New Loan Application</h1>
        <p className="page-subtitle">Apply for a loan by filling out the form below</p>
      </div>

      {toast && (
        <div className="toast error">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application Details</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="label" htmlFor="loan_type">Loan Type *</label>
                <select
                  id="loan_type"
                  className="select"
                  value={form.loan_type}
                  onChange={(e) => setForm({ ...form, loan_type: e.target.value as any })}
                  required
                >
                  {LOAN_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="label" htmlFor="amount">Amount *</label>
                <input
                  type="number"
                  id="amount"
                  className="input"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                  min="1000"
                  max="10000000"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="label" htmlFor="purpose">Purpose *</label>
              <textarea
                id="purpose"
                className="textarea"
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                maxLength={500}
                required
              />
            </div>

            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="label" htmlFor="tenure_months">Tenure (months)</label>
                <input
                  type="number"
                  id="tenure_months"
                  className="input"
                  value={form.tenure_months || ''}
                  onChange={(e) => setForm({ ...form, tenure_months: e.target.value ? Number(e.target.value) : undefined })}
                  min="6"
                  max="360"
                />
              </div>
              
              <div className="form-group">
                <label className="label" htmlFor="monthly_income">Monthly Income</label>
                <input
                  type="number"
                  id="monthly_income"
                  className="input"
                  value={form.monthly_income || ''}
                  onChange={(e) => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : undefined })}
                  min="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="label" htmlFor="employment_type">Employment Type</label>
                <select
                  id="employment_type"
                  className="select"
                  value={form.employment_type || ''}
                  onChange={(e) => setForm({ ...form, employment_type: e.target.value as any || undefined })}
                >
                  <option value="">Select employment type</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="label" htmlFor="company_name">Company Name</label>
                <input
                  type="text"
                  id="company_name"
                  className="input"
                  value={form.company_name || ''}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value || undefined })}
                  maxLength={200}
                />
              </div>
            </div>

            <div className="actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/applications')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}