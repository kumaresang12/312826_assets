import { useState } from 'react';
import { calculate_conversion } from '../api-client';
import type { ConversionCalculateResponse } from '../types';
import { CURRENCY_OPTIONS, type CurrencyCode } from '../types';
export default function CalculatePage() {
  const [sourceCurrency, setSourceCurrency] = useState<CurrencyCode>('USD');
  const [targetCurrency, setTargetCurrency] = useState<CurrencyCode>('EUR');
  const [amount, setAmount] = useState<string>('100');
  const [result, setResult] = useState<ConversionCalculateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleCalculate = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await calculate_conversion({
        source_currency: sourceCurrency,
        target_currency: targetCurrency,
        source_amount: numAmount
      });
      setResult(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quick Calculate</h1>
        <p className="page-subtitle">Calculate conversion without saving to history</p>
      </div>
      <div className="card" style={{ maxWidth: '500px' }}>
        <div className="form-group">
          <label className="form-label">Amount</label>
          <input
            type="number"
            className="form-input"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min="0.01"
            step="0.01"
          />
        </div>
        <div className="form-group">
          <label className="form-label">From</label>
          <select className="form-select" value={sourceCurrency} onChange={(e) => setSourceCurrency(e.target.value as CurrencyCode)}>
            {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">To</label>
          <select className="form-select" value={targetCurrency} onChange={(e) => setTargetCurrency(e.target.value as CurrencyCode)}>
            {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button className="btn btn-primary" onClick={handleCalculate} disabled={loading} style={{ width: '100%' }}>
          {loading ? 'Calculating...' : 'Calculate'}
        </button>
        {error && <p style={{ color: 'var(--danger)', marginTop: '1rem' }}>{error}</p>}
        {result && (
          <div className="result-display" style={{ marginTop: '1.5rem' }}>
            <div className="result-amount">
              {result.converted_amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {result.target_currency}
            </div>
            <div className="result-rate">
              1 {result.source_currency} = {result.exchange_rate.toFixed(4)} {result.target_currency}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}