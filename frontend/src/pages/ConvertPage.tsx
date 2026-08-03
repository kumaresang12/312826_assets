import { useState, useEffect } from 'react';
import { get_currencies, get_exchange_rates, convert_currency, create_favorite } from '../api-client';
import type { Currency, CreateConversion, Conversion } from '../types';

function ConvertPage() {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [form, setForm] = useState<CreateConversion>({
    amount: 1,
    from_currency: 'USD',
    to_currency: 'EUR',
  });
  const [result, setResult] = useState<number | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [converting, setConverting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadCurrencies();
  }, []);

  useEffect(() => {
    if (form.from_currency && form.to_currency && form.from_currency !== form.to_currency) {
      if (debounce) clearTimeout(debounce);
      setDebounce(setTimeout(() => {
        fetchRate();
      }, 500));
    }
  }, [form.from_currency, form.to_currency, form.amount]);

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies();
      setCurrencies(data);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const fetchRate = async () => {
    if (!form.from_currency || !form.to_currency || form.from_currency === form.to_currency) {
      setResult(null);
      setRate(null);
      return;
    }

    setLoading(true);
    try {
      const rates = await get_exchange_rates(form.from_currency);
      const exchangeRate = rates.rates[form.to_currency];
      if (exchangeRate) {
        setRate(exchangeRate);
        setResult(form.amount * exchangeRate);
      }
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    setForm(prev => ({
      ...prev,
      from_currency: prev.to_currency,
      to_currency: prev.from_currency,
    }));
  };

  const handleConvert = async () => {
    setConverting(true);
    try {
      await convert_currency(form);
      setToast('Conversion saved to history!');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setConverting(false);
    }
  };

  const handleAddFavorite = async () => {
    try {
      await create_favorite({
        from_currency: form.from_currency,
        to_currency: form.to_currency,
        label: `${form.from_currency} to ${form.to_currency}`,
      });
      setToast('Added to favorites!');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    const currencyData = currencies.find(c => c.code === currency);
    return `${currencyData?.symbol || currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Currency Converter</h1>
        <p className="page-subtitle">Convert currencies with real-time exchange rates</p>
      </div>

      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="card">
          <div className="card-content">
            <div className="grid grid-2" style={{ alignItems: 'end' }}>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.amount}
                  onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  min="0.01"
                  step="0.01"
                />
              </div>
              <div className="form-group">
                <label className="form-label">From</label>
                <select
                  className="form-select"
                  value={form.from_currency}
                  onChange={(e) => setForm(prev => ({ ...prev, from_currency: e.target.value }))}
                >
                  {currencies.map(currency => (
                    <option key={currency.code} value={currency.code}>
                      {currency.flag_emoji ? `${currency.flag_emoji} ` : ''}{currency.code} - {currency.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', margin: '1rem 0' }}>
              <button className="swap-btn" onClick={handleSwap}>
                ↕️
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">To</label>
              <select
                className="form-select"
                value={form.to_currency}
                onChange={(e) => setForm(prev => ({ ...prev, to_currency: e.target.value }))}
              >
                {currencies.map(currency => (
                  <option key={currency.code} value={currency.code}>
                    {currency.flag_emoji ? `${currency.flag_emoji} ` : ''}{currency.code} - {currency.name}
                  </option>
                ))}
              </select>
            </div>

            {result !== null && rate !== null && (
              <div className="conversion-result">
                <div className="conversion-amount">
                  {formatCurrency(result, form.to_currency)}
                </div>
                <div className="conversion-rate">
                  1 {form.from_currency} = {rate.toFixed(6)} {form.to_currency}
                  {loading && <span className="spinner" style={{ marginLeft: '0.5rem' }}></span>}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                className="btn btn-primary"
                onClick={handleConvert}
                disabled={converting || !result}
                style={{ flex: 1 }}
              >
                {converting ? <span className="spinner"></span> : null}
                Save Conversion
              </button>
              <button
                className="btn btn-secondary"
                onClick={handleAddFavorite}
                disabled={!form.from_currency || !form.to_currency}
              >
                ⭐ Add to Favorites
              </button>
            </div>
          </div>
        </div>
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

export default ConvertPage;