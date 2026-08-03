import { useState, useEffect } from 'react';
import { get_exchange_rates, get_currencies } from '../api-client';
import type { ExchangeRates, Currency } from '../types';

function RatesPage() {
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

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
      setToast((error as Error).message);
    }
  };

  const loadRates = async () => {
    setLoading(true);
    try {
      const data = await get_exchange_rates(baseCurrency);
      setRates(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const filteredRates = rates ? Object.entries(rates.rates).filter(([currency]) => {
    const currencyData = currencies.find(c => c.code === currency);
    const searchLower = searchTerm.toLowerCase();
    return currency.toLowerCase().includes(searchLower) ||
           (currencyData?.name || '').toLowerCase().includes(searchLower);
  }) : [];

  const getSourceColor = (source: string) => {
    switch (source) {
      case 'live': return 'var(--success)';
      case 'cached': return 'var(--warning)';
      case 'fallback': return 'var(--error)';
      default: return 'var(--text-secondary)';
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exchange Rates</h1>
        <p className="page-subtitle">Current exchange rates for all supported currencies</p>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label className="form-label">Base Currency</label>
          <select
            className="form-select"
            value={baseCurrency}
            onChange={(e) => setBaseCurrency(e.target.value)}
          >
            {currencies.map(currency => (
              <option key={currency.code} value={currency.code}>
                {currency.flag_emoji ? `${currency.flag_emoji} ` : ''}{currency.code} - {currency.name}
              </option>
            ))}
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label className="form-label">Search Currency</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by code or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {rates && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <strong>Last Updated:</strong> {new Date(rates.timestamp).toLocaleString()}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>Data Source:</span>
                <span style={{ 
                  color: getSourceColor(rates.source),
                  fontWeight: '600',
                  textTransform: 'capitalize'
                }}>
                  {rates.source}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        {loading ? (
          <div className="card-content">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
              <div className="spinner" style={{ width: '24px', height: '24px' }}></div>
            </div>
          </div>
        ) : (
          <>
            <div className="card-header">
              <div className="card-title">
                Exchange Rates (Base: {baseCurrency})
              </div>
              <div className="card-description">
                {filteredRates.length} of {rates ? Object.keys(rates.rates).length : 0} currencies shown
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Currency</th>
                    <th>Name</th>
                    <th>Rate</th>
                    <th>Inverse Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRates.map(([currency, rate]) => {
                    const currencyData = currencies.find(c => c.code === currency);
                    return (
                      <tr key={currency}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '1.2rem' }}>{currencyData?.flag_emoji}</span>
                            <strong>{currency}</strong>
                          </div>
                        </td>
                        <td>{currencyData?.name || 'Unknown'}</td>
                        <td>
                          <strong>{rate.toFixed(6)}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            1 {baseCurrency} = {rate.toFixed(6)} {currency}
                          </div>
                        </td>
                        <td>
                          <strong>{(1 / rate).toFixed(6)}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            1 {currency} = {(1 / rate).toFixed(6)} {baseCurrency}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', color: 'white', marginLeft: '1rem', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default RatesPage;