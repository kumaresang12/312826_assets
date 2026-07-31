import { useState, useEffect } from 'react';
import { list_exchange_rates } from '../api-client';
import type { ExchangeRatesResponse } from '../types';
import { CURRENCY_OPTIONS, type CurrencyCode } from '../types';
export default function ExchangeRatesPage() {
  const [rates, setRates] = useState<ExchangeRatesResponse | null>(null);
  const [baseCurrency, setBaseCurrency] = useState<CurrencyCode>('USD');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadRates();
  }, [baseCurrency]);
  const loadRates = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_exchange_rates(baseCurrency);
      setRates(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString();
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exchange Rates</h1>
        <p className="page-subtitle">Current exchange rates relative to base currency</p>
      </div>
      <div className="card">
        <div className="card-header">
          <div className="form-group" style={{ marginBottom: 0, minWidth: '200px' }}>
            <label className="form-label">Base Currency</label>
            <select
              className="form-select"
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value as CurrencyCode)}
            >
              {CURRENCY_OPTIONS.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        {loading && (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="loading-spinner" />
          </div>
        )}
        {error && <div style={{ color: 'var(--danger)', padding: '1rem' }}>{error}</div>}
        {rates && !loading && (
          <div>
            <p className="time-ago" style={{ marginBottom: '1rem' }}>
              Last updated: {formatDate(rates.last_updated)}
            </p>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Currency</th>
                  <th>Rate</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(rates.rates).map(([code, rate]) => (
                  <tr key={code}>
                    <td>
                      <span className={`currency-pill ${code.toLowerCase()}`}>{code}</span>
                    </td>
                    <td className="amount-display">{rate.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}