import { useState, useEffect } from 'react';
import { convert_currency, get_exchange_rates } from '../api-client';
import { CURRENCY_OPTIONS } from '../types';
import type { Currency, ConversionResult, ExchangeRates } from '../types';

export default function ConvertPage() {
  const [amount, setAmount] = useState<number>(1);
  const [fromCurrency, setFromCurrency] = useState<Currency>('USD');
  const [toCurrency, setToCurrency] = useState<Currency>('EUR');
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadRates = async () => {
    try {
      const data = await get_exchange_rates({ base_currency: 'USD' });
      setRates(data);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const performConversion = async () => {
    if (!amount || amount <= 0) return;
    
    setLoading(true);
    setError(null);
    try {
      const data = await convert_currency({
        amount,
        from_currency: fromCurrency,
        to_currency: toCurrency
      });
      setResult(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSwapCurrencies = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
  };

  const handleRefreshRates = async () => {
    setToast('Refreshing rates...');
    await loadRates();
    setToast('Rates updated');
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    loadRates();
  }, []);

  useEffect(() => {
    if (amount > 0 && fromCurrency && toCurrency) {
      performConversion();
    }
  }, [amount, fromCurrency, toCurrency]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Currency Converter</h1>
        <p className="page-description">Convert currencies using live exchange rates</p>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Convert Currency</h2>
          <button onClick={handleRefreshRates} className="btn btn-secondary btn-sm">
            Refresh Rates
          </button>
        </div>

        <div className="converter-form">
          <div className="form-group">
            <label className="form-label">Amount</label>
            <input
              type="number"
              className="form-input"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              min="0.01"
              step="0.01"
            />
            <select
              className="form-select"
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value as Currency)}
              style={{ marginTop: '0.5rem' }}
            >
              {CURRENCY_OPTIONS.map(currency => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </div>

          <button className="swap-btn" onClick={handleSwapCurrencies}>
            ⇄
          </button>

          <div className="form-group">
            <label className="form-label">To</label>
            <div style={{ height: '44px', display: 'flex', alignItems: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>
              {loading ? '...' : result ? result.converted_amount.toFixed(2) : '0.00'}
            </div>
            <select
              className="form-select"
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value as Currency)}
              style={{ marginTop: '0.5rem' }}
            >
              {CURRENCY_OPTIONS.map(currency => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </div>
        </div>

        {result && (
          <div className="conversion-result">
            <div className="conversion-amount">
              {result.converted_amount.toFixed(2)} {result.to_currency}
            </div>
            <div className="conversion-rate">
              1 {result.from_currency} = {result.rate.toFixed(4)} {result.to_currency}
            </div>
            <div className="conversion-rate">
              Provider: {result.provider} • {new Date(result.timestamp).toLocaleString()}
            </div>
          </div>
        )}
      </div>

      {rates && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Current Exchange Rates</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
            {Object.entries(rates.rates).map(([currency, rate]) => (
              <div key={currency} style={{ textAlign: 'center', padding: '1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius)' }}>
                <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{currency}</div>
                <div style={{ color: 'var(--text-secondary)' }}>{rate.toFixed(4)}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Base: {rates.base_currency} • Updated: {new Date(rates.timestamp).toLocaleString()}
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}