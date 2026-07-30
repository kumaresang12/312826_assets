import { useState, useEffect } from 'react';
import { calculate_compound_interest } from '../api-client';
import type { CompoundInterestRequest, CalculationResponse, CompoundingFrequency } from '../types';
import { COMPOUNDING_FREQUENCY_OPTIONS } from '../types';

export default function CompoundInterestPage() {
  const [form, setForm] = useState<CompoundInterestRequest>({
    principal: 10000,
    annual_rate: 5,
    time_years: 10,
    compounding_frequency: 'monthly',
    periodic_contribution: 0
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
      const res = await calculate_compound_interest(form);
      setResult(res);
      setToast('Calculation saved');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const details = result?.result_details as { future_value?: number; interest_earned?: number } | null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compound Interest Calculator</h1>
        <p className="page-subtitle">Calculate future value and interest earned</p>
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
            <label className="form-label">Time Period (Years)</label>
            <input
              type="number"
              className="form-input"
              value={form.time_years}
              onChange={e => setForm({ ...form, time_years: Number(e.target.value) })}
              min={0.01}
              step={0.5}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Compounding Frequency</label>
            <select
              className="form-select"
              value={form.compounding_frequency}
              onChange={e => setForm({ ...form, compounding_frequency: e.target.value as CompoundingFrequency })}
              required
            >
              {COMPOUNDING_FREQUENCY_OPTIONS.map(f => (
                <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Periodic Contribution ($)</label>
            <input
              type="number"
              className="form-input"
              value={form.periodic_contribution}
              onChange={e => setForm({ ...form, periodic_contribution: Number(e.target.value) })}
              min={0}
              step={10}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Calculating...' : 'Calculate'}
          </button>
        </form>
        {result && (
          <div className="result-panel">
            <div className="result-item">
              <span className="result-label">Future Value</span>
              <span className="result-value">${details?.future_value?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || result.result.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            {details?.interest_earned !== undefined && (
              <div className="result-item">
                <span className="result-label">Interest Earned</span>
                <span className="result-value positive">${details.interest_earned.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}