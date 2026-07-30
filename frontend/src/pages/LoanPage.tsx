import { useState, useEffect } from 'react';
import { calculate_loan_payment } from '../api-client';
import type { LoanCalculationRequest, CalculationResponse } from '../types';

export default function LoanPage() {
  const [form, setForm] = useState<LoanCalculationRequest>({
    principal: 100000,
    annual_rate: 5,
    term_years: 30
  });
  const [result, setResult] = useState<CalculationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await calculate_loan_payment(form);
      setResult(res);
      setToast('Calculation saved');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const details = result?.result_details as { monthly_payment?: number; total_interest?: number; total_payment?: number } | null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Calculator</h1>
        <p className="page-subtitle">Calculate monthly payments and total interest</p>
      </div>
      <div className="card" style={{ maxWidth: 500 }}>
        <form onSubmit={handleSubmit} className="financial-form">
          <div className="form-group">
            <label className="form-label">Principal Amount ($)</label>
            <input
              type="number"
              className="form-input"
              value={form.principal}
              onChange={e => setForm({ ...form, principal: Number(e.target.value) })}
              min={0.01}
              step={100}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Annual Interest Rate (%)</label>
            <input
              type="number"
              className="form-input"
              value={form.annual_rate}
              onChange={e => setForm({ ...form, annual_rate: Number(e.target.value) })}
              min={0}
              step={0.1}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Loan Term (Years)</label>
            <input
              type="number"
              className="form-input"
              value={form.term_years}
              onChange={e => setForm({ ...form, term_years: Number(e.target.value) })}
              min={1}
              max={50}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Calculating...' : 'Calculate'}
          </button>
        </form>
        {result && (
          <div className="result-panel">
            <div className="result-item">
              <span className="result-label">Monthly Payment</span>
              <span className="result-value">${details?.monthly_payment?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || result.result.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            {details?.total_interest !== undefined && (
              <div className="result-item">
                <span className="result-label">Total Interest</span>
                <span className="result-value">${details.total_interest.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            {details?.total_payment !== undefined && (
              <div className="result-item">
                <span className="result-label">Total Payment</span>
                <span className="result-value">${details.total_payment.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}