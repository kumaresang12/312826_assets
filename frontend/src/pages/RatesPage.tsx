import { useState, useEffect } from 'react';
import { get_exchange_rates } from '../api-client';
import { CURRENCY_OPTIONS } from '../types';
import type { Currency, ExchangeRates } from '../types';

export default function RatesPage() {
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [baseCurrency, setBaseCurrency] = useState<Currency>('USD');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRates = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_exchange_rates({ base_currency: baseCurrency });
      setRates(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRates();
  }, [baseCurrency]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exchange Rates</h1>
        <p className="page-description">Current exchange rates from various providers</p>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Current Rates</h2>
          <div className="form-group" style={{ marginBottom: 0, width: '200px' }}>
            <label className="form-label">Base Currency</label>
            <select
              className="form-select"
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value as Currency)}
            >
              {CURRENCY_OPTIONS.map(currency => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading exchange rates...</div>
        ) : rates ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              {Object.entries(rates.rates).map(([currency, rate]) => (
                <div key={currency} className="card" style={{ margin: 0, textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                    {currency}
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                    {rate.toFixed(4)}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    1 {rates.base_currency} = {rate.toFixed(4)} {currency}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '1rem', borderTop: '1px solid var(--border-color)' }}>
              <div>Provider: {rates.provider}</div>
              <div>Last Updated: {new Date(rates.timestamp).toLocaleString()}</div>
            </div>
          </>
        ) : (
          <div className="empty-state">No exchange rates available</div>
        )}
      </div>
    </div>
  );
}