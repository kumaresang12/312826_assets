import { useState, useEffect } from 'react';
import { get_exchange_rates, get_currencies } from '../api-client';
import type { ExchangeRatesResponse, CurrencyResponse } from '../types';

export default function ExchangeRatesPage() {
  const [rates, setRates] = useState<ExchangeRatesResponse | null>(null);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const curr = await get_currencies();
        setCurrencies(curr);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const loadRates = async () => {
      setLoading(true);
      try {
        const data = await get_exchange_rates(baseCurrency);
        setRates(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadRates();
  }, [baseCurrency]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exchange Rates</h1>
      </div>
      <div className="card">
        <div className="form-group" style={{ maxWidth: 300 }}>
          <label className="form-label">Base Currency</label>
          <select
            className="form-select"
            value={baseCurrency}
            onChange={e => setBaseCurrency(e.target.value)}
          >
            {currencies.map(c => (
              <option key={c.code} value={c.code}>
                {c.flag_emoji} {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <div className="error-text">{error}</div>
        ) : rates ? (
          <>
            <p style={{ marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Last updated: {formatDate(rates.last_updated)}
              {rates.source && (
                <span className={`pill pill-${rates.source}`} style={{ marginLeft: '0.5rem' }}>
                  {rates.source}
                </span>
              )}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
              {Object.entries(rates.rates).map(([code, rate]) => {
                const curr = currencies.find(c => c.code === code);
                return (
                  <div key={code} style={{ padding: '0.75rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
                    <div style={{ fontWeight: 600 }}>{curr?.flag_emoji} {code}</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {rate.toFixed(4)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{curr?.name}</div>
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}