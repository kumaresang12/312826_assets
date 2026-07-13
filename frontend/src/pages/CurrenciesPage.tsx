import { useState, useEffect } from 'react';
import { get_currencies, create_conversion, create_favorite, get_latest_rates } from '../api-client';
import type { CurrencyResponse, ConversionRequest } from '../types';

export default function CurrenciesPage() {
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [form, setForm] = useState<ConversionRequest>({
    from_currency: 'USD',
    to_currency: 'EUR',
    amount: 100
  });
  const [result, setResult] = useState<{ amount: number; rate: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    loadCurrencies();
  }, []);

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies();
      setCurrencies(data);
    } catch (error) {
      showToast((error as Error).message, 'error');
    }
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast(message);
    setToastType(type);
    setTimeout(() => setToast(null), 5000);
  };

  const handleSwap = () => {
    setForm(prev => ({
      ...prev,
      from_currency: prev.to_currency,
      to_currency: prev.from_currency
    }));
    setResult(null);
  };

  const handleConvert = async () => {
    if (!form.amount || form.amount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    setLoading(true);
    try {
      const conversion = await create_conversion(form);
      setResult({
        amount: conversion.converted_amount,
        rate: conversion.exchange_rate
      });
      showToast('Conversion successful!');
    } catch (error) {
      showToast((error as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToFavorites = async () => {
    try {
      await create_favorite({
        from_currency: form.from_currency,
        to_currency: form.to_currency
      });
      showToast('Added to favorites!');
    } catch (error) {
      showToast((error as Error).message, 'error');
    }
  };

  const getCurrencyDisplay = (code: string) => {
    const currency = currencies.find(c => c.code === code);
    return currency ? `${currency.symbol} ${code} - ${currency.name}` : code;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">Currency Converter</h2>
        <p className="page-subtitle">Convert between currencies with real-time exchange rates</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Convert Currency</h3>
        </div>

        <div className="converter-form">
          <div className="form-group">
            <label className="form-label">From</label>
            <select
              className="form-select"
              value={form.from_currency}
              onChange={(e) => setForm(prev => ({ ...prev, from_currency: e.target.value }))}
            >
              {currencies.map(currency => (
                <option key={currency.code} value={currency.code}>
                  {getCurrencyDisplay(currency.code)}
                </option>
              ))}
            </select>
          </div>

          <button
            className="swap-btn"
            onClick={handleSwap}
            title="Swap currencies"
          >
            ⇄
          </button>

          <div className="form-group">
            <label className="form-label">To</label>
            <select
              className="form-select"
              value={form.to_currency}
              onChange={(e) => setForm(prev => ({ ...prev, to_currency: e.target.value }))}
            >
              {currencies.map(currency => (
                <option key={currency.code} value={currency.code}>
                  {getCurrencyDisplay(currency.code)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Amount</label>
            <input
              type="number"
              className="form-input"
              value={form.amount}
              onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
              min="0"
              step="0.01"
            />
          </div>
        </div>

        <div className="form-row" style={{ marginTop: '1.5rem', gap: '1rem' }}>
          <button
            className="btn btn-primary"
            onClick={handleConvert}
            disabled={loading}
          >
            {loading ? 'Converting...' : 'Convert'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleAddToFavorites}
          >
            Add to Favorites
          </button>
        </div>

        {result && (
          <div className="conversion-result">
            <div className="conversion-amount">
              {result.amount.toFixed(2)} {form.to_currency}
            </div>
            <div className="conversion-rate">
              1 {form.from_currency} = {result.rate.toFixed(6)} {form.to_currency}
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className={`toast ${toastType}`}>
          {toast}
        </div>
      )}
    </div>
  );
}