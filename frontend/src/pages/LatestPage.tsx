import { useState, useEffect } from 'react';
import { get_latest_rates, get_currencies } from '../api-client';
import type { ExchangeRatesResponse, CurrencyResponse } from '../types';

export default function LatestPage() {
  const [rates, setRates] = useState<ExchangeRatesResponse | null>(null);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadCurrencies();
  }, []);

  useEffect(() => {
    loadRates();
  }, [baseCurrency]);

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies();
      setCurrencies(data);
    } catch (error) {
      showToast((error as Error).message);
    }
  };

  const loadRates = async () => {
    setLoading(true);
    try {
      const data = await get_latest_rates(baseCurrency);
      setRates(data);
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 5000);
  };

  const getCurrencyName = (code: string) => {
    const currency = currencies.find(c => c.code === code);
    return currency ? currency.name : code;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">Latest Exchange Rates</h2>
        <p className="page-subtitle">Real-time currency exchange rates</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Current Rates</h3>
          <div className="form-group" style={{ margin: 0, minWidth: '200px' }}>
            <label className="form-label">Base Currency</label>
            <select
              className="form-select"
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value)}
            >
              {currencies.map(currency => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading rates...</div>
        ) : rates ? (
          <div>
            <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>
              Base: {rates.base} | Date: {rates.date}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
              {Object.entries(rates.rates).map(([currency, rate]) => (
                <div
                  key={currency}
                  style={{
                    padding: '1rem',
                    background: 'var(--background)',
                    borderRadius: '0.5rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '600' }}>{currency}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                      {getCurrencyName(currency)}
                    </div>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--primary-color)' }}>
                    {rate.toFixed(6)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-title">No rates available</div>
            <p>Select a base currency to view exchange rates</p>
          </div>
        )}
      </div>

      {toast && (
        <div className="toast error">
          {toast}
        </div>
      )}
    </div>
  );
}