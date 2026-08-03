import { useState, useEffect } from 'react';
import { get_exchange_rates } from '../api-client';
import type { ExchangeRateResponse, Currency } from '../types';
import { CURRENCY_OPTIONS } from '../types';

function ExchangeRatesPage() {
  const [rates, setRates] = useState<ExchangeRateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [baseCurrency, setBaseCurrency] = useState<Currency>('USD');

  const loadRates = async (base: Currency) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_exchange_rates({ base_currency: base });
      setRates(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRates(baseCurrency);
  }, [baseCurrency]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exchange Rates</h1>
        <p className="page-description">Current exchange rates for all supported currencies</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="form-group">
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
        
        <div className="card-content">
          {error && <div className="error">{error}</div>}
          
          {loading ? (
            <div className="loading">Loading exchange rates...</div>
          ) : rates ? (
            <>
              <div className="rate-info">
                Last updated: {new Date(rates.last_updated).toLocaleString()}
              </div>
              
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Currency</th>
                      <th>Rate (1 {rates.base} =)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(rates.rates).map(([currency, rate]) => (
                      <tr key={currency}>
                        <td>{currency}</td>
                        <td>{rate.toFixed(6)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default ExchangeRatesPage;