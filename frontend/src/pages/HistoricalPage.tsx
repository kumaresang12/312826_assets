import { useState, useEffect } from 'react';
import { get_historical_rates, get_currencies } from '../api-client';
import type { ExchangeRatesResponse, CurrencyResponse } from '../types';

export default function HistoricalPage() {
  const [rates, setRates] = useState<ExchangeRatesResponse | null>(null);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadCurrencies();
  }, []);

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies();
      setCurrencies(data);
    } catch (error) {
      showToast((error as Error).message);
    }
  };

  const loadRates = async () => {
    if (!date || !baseCurrency) return;

    setLoading(true);
    try {
      const data = await get_historical_rates(date, baseCurrency);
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
        <h2 className="page-title">Historical Exchange Rates</h2>
        <p className="page-subtitle">View exchange rates for specific dates</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Historical Rates</h3>
        </div>

        <div className="filters">
          <div className="form-group">
            <label className="form-label">Date</label>
            <input
              type="date"
              className="form-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>
          <div className="form-group">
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
          <button
            className="btn btn-primary"
            onClick={loadRates}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Get Rates'}
          </button>
        </div>

        {rates ? (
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
            <div className="empty-state-title">No rates loaded</div>
            <p>Select a date and base currency to view historical rates</p>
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