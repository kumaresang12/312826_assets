import { useState, useEffect } from 'react';
import { calculate_roi } from '../api-client';
import type { RoiCalculationRequest, CalculationResponse } from '../types';

export default function RoiPage() {
  const [form, setForm] = useState<RoiCalculationRequest>({
    initial_investment: 10000,
    final_value: 15000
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
      const res = await calculate_roi(form);
      setResult(res);
      setToast('Calculation saved');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const details = result?.result_details as { roi_percentage?: number; gain_loss?: number } | null;
  const roiValue = details?.roi_percentage ?? result?.result ?? 0;
  const gainLoss = details?.gain_loss ?? (form.final_value - form.initial_investment);
  const isPositive = roiValue >= 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">ROI Calculator</h1>
        <p className="page-subtitle">Calculate return on investment</p>
      </div>
      <div className="card" style={{ maxWidth: 500 }}>
        <form onSubmit={handleSubmit} className="financial-form">
          <div className="form-group">
            <label className="form-label">Initial Investment ($)</label>
            <input
              type="number"
              className="form-input"
              value={form.initial_investment}
              onChange={e => setForm({ ...form, initial_investment: Number(e.target.value) })}
              min={0.01}
              step={100}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Final Value ($)</label>
            <input
              type="number"
              className="form-input"
              value={form.final_value}
              onChange={e => setForm({ ...form, final_value: Number(e.target.value) })}
              min={0}
              step={100}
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
              <span className="result-label">ROI</span>
              <span className={`result-value ${isPositive ? 'positive' : 'negative'}`}>
                {isPositive ? '+' : ''}{roiValue.toFixed(2)}%
              </span>
            </div>
            <div className="result-item">
              <span className="result-label">Gain/Loss</span>
              <span className={`result-value ${isPositive ? 'positive' : 'negative'}`}>
                {isPositive ? '+' : ''}${gainLoss.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}