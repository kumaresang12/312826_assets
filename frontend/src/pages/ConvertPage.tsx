import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { convert_currency, get_exchange_rates, create_favorite, create_conversion_history } from '../api-client';
import type { ConversionResponse, ExchangeRateResponse, Currency, FavoriteRequest } from '../types';
import { CURRENCY_OPTIONS } from '../types';

function ConvertPage() {
  const navigate = useNavigate();
  const [amount, setAmount] = useState<string>('1');
  const [fromCurrency, setFromCurrency] = useState<Currency>('USD');
  const [toCurrency, setToCurrency] = useState<Currency>('EUR');
  const [conversion, setConversion] = useState<ConversionResponse | null>(null);
  const [rates, setRates] = useState<ExchangeRateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showFavoriteModal, setShowFavoriteModal] = useState(false);
  const [favoriteForm, setFavoriteForm] = useState<FavoriteRequest>({
    from_currency: 'USD',
    to_currency: 'EUR',
    nickname: ''
  });

  const loadRates = async () => {
    try {
      const data = await get_exchange_rates();
      setRates(data);
    } catch (err) {
      console.error('Failed to load rates:', err);
    }
  };

  const performConversion = async () => {
    if (!amount || Number(amount) <= 0) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const result = await convert_currency({
        amount: Number(amount),
        from_currency: fromCurrency,
        to_currency: toCurrency
      });
      setConversion(result);
      
      await create_conversion_history({
        amount: result.amount,
        from_currency: result.from_currency,
        to_currency: result.to_currency,
        converted_amount: result.converted_amount,
        exchange_rate: result.exchange_rate
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const swapCurrencies = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
  };

  const handleAddToFavorites = () => {
    setFavoriteForm({
      from_currency: fromCurrency,
      to_currency: toCurrency,
      nickname: `${fromCurrency} to ${toCurrency}`
    });
    setShowFavoriteModal(true);
  };

  const saveFavorite = async () => {
    try {
      await create_favorite(favoriteForm);
      setToast('Added to favorites');
      setShowFavoriteModal(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    loadRates();
  }, []);

  useEffect(() => {
    if (amount && Number(amount) > 0) {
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
        <p className="page-description">Convert between currencies with real-time exchange rates</p>
      </div>

      <div className="card">
        <div className="card-content">
          {error && <div className="error">{error}</div>}
          
          <div className="converter-grid">
            <div className="form-group">
              <label className="form-label">Amount</label>
              <input
                type="number"
                className="form-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0.01"
                step="0.01"
              />
              <select
                className="form-select"
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value as Currency)}
              >
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
            
            <button
              type="button"
              className="swap-button"
              onClick={swapCurrencies}
            >
              ⇄
            </button>
            
            <div className="form-group">
              <label className="form-label">Converted Amount</label>
              <select
                className="form-select"
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value as Currency)}
              >
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
          </div>

          {loading && <div className="loading">Converting...</div>}
          
          {conversion && (
            <div className="conversion-result">
              <div className="conversion-amount">
                {conversion.converted_amount.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })} {conversion.to_currency}
              </div>
              <div className="conversion-rate">
                1 {conversion.from_currency} = {conversion.exchange_rate.toFixed(6)} {conversion.to_currency}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="button button-secondary"
              onClick={loadRates}
            >
              Refresh Rates
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={handleAddToFavorites}
            >
              Add to Favorites
            </button>
          </div>

          {rates && (
            <div className="rate-info">
              Exchange rates last updated: {new Date(rates.last_updated).toLocaleString()}
            </div>
          )}
        </div>
      </div>

      {showFavoriteModal && (
        <div className="modal-overlay" onClick={() => setShowFavoriteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add to Favorites</h2>
              <button
                className="modal-close"
                onClick={() => setShowFavoriteModal(false)}
              >
                ×
              </button>
            </div>
            
            <div className="form-group">
              <label className="form-label">From Currency</label>
              <select
                className="form-select"
                value={favoriteForm.from_currency}
                onChange={(e) => setFavoriteForm({
                  ...favoriteForm,
                  from_currency: e.target.value as Currency
                })}
              >
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">To Currency</label>
              <select
                className="form-select"
                value={favoriteForm.to_currency}
                onChange={(e) => setFavoriteForm({
                  ...favoriteForm,
                  to_currency: e.target.value as Currency
                })}
              >
                {CURRENCY_OPTIONS.map(currency => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Nickname (Optional)</label>
              <input
                type="text"
                className="form-input"
                value={favoriteForm.nickname || ''}
                onChange={(e) => setFavoriteForm({
                  ...favoriteForm,
                  nickname: e.target.value
                })}
                maxLength={100}
              />
            </div>
            
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setShowFavoriteModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={saveFavorite}
              >
                Save Favorite
              </button>
            </div>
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

export default ConvertPage;