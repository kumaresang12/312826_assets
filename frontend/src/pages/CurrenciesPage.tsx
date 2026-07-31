import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { calculate_conversion, create_conversion, list_favorites, create_favorite, delete_favorite, list_currencies } from '../api-client';
import type { ConversionCalculateResponse, FavoriteResponse, FavoriteCreateRequest, CurrencyResponse } from '../types';
import { CURRENCY_OPTIONS, type CurrencyCode } from '../types';
export default function ConverterPage() {
  const [searchParams] = useSearchParams();
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [sourceCurrency, setSourceCurrency] = useState<CurrencyCode>((searchParams.get('source') as CurrencyCode) || 'USD');
  const [targetCurrency, setTargetCurrency] = useState<CurrencyCode>((searchParams.get('target') as CurrencyCode) || 'EUR');
  const [amount, setAmount] = useState<string>(searchParams.get('amount') || '1000');
  const [result, setResult] = useState<ConversionCalculateResponse | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [showFavoriteModal, setShowFavoriteModal] = useState(false);
  const [favoriteLabel, setFavoriteLabel] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [rotating, setRotating] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadCurrencies();
    loadFavorites();
  }, []);
  const loadCurrencies = async () => {
    try {
      const data = await list_currencies();
      setCurrencies(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const loadFavorites = async () => {
    try {
      const data = await list_favorites();
      setFavorites(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const doCalculate = useCallback(async (src: CurrencyCode, tgt: CurrencyCode, amt: string) => {
    const numAmount = parseFloat(amt.replace(/,/g, ''));
    if (isNaN(numAmount) || numAmount <= 0) {
      setResult(null);
      return;
    }
    setCalculating(true);
    try {
      const data = await calculate_conversion({
        source_currency: src,
        target_currency: tgt,
        source_amount: numAmount
      });
      setResult(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCalculating(false);
    }
  }, []);
  const handleAmountChange = (value: string) => {
    const cleaned = value.replace(/[^0-9.]/g, '');
    setAmount(cleaned);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      doCalculate(sourceCurrency, targetCurrency, cleaned);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSourceChange = (value: CurrencyCode) => {
    setSourceCurrency(value);
    doCalculate(value, targetCurrency, amount);
  };
  const handleTargetChange = (value: CurrencyCode) => {
    setTargetCurrency(value);
    doCalculate(sourceCurrency, value, amount);
  };
  const handleSwap = () => {
    setRotating(true);
    setTimeout(() => setRotating(false), 300);
    const newSource = targetCurrency;
    const newTarget = sourceCurrency;
    setSourceCurrency(newSource);
    setTargetCurrency(newTarget);
    doCalculate(newSource, newTarget, amount);
  };
  const handleSaveConversion = async () => {
    if (!result) return;
    setSaving(true);
    try {
      await create_conversion({
        source_currency: sourceCurrency,
        target_currency: targetCurrency,
        source_amount: result.source_amount
      });
      showToast('Conversion saved to history!', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleAddFavorite = async () => {
    try {
      const data: FavoriteCreateRequest = {
        source_currency: sourceCurrency,
        target_currency: targetCurrency
      };
      if (favoriteLabel.trim()) data.label = favoriteLabel.trim();
      await create_favorite(data);
      await loadFavorites();
      setShowFavoriteModal(false);
      setFavoriteLabel('');
      showToast('Added to favorites!', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDeleteFavorite = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Remove this favorite?')) return;
    try {
      await delete_favorite(id);
      setFavorites(favorites.filter(f => f.id !== id));
      showToast('Favorite removed', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUseFavorite = (fav: FavoriteResponse) => {
    setSourceCurrency(fav.source_currency as CurrencyCode);
    setTargetCurrency(fav.target_currency as CurrencyCode);
    doCalculate(fav.source_currency as CurrencyCode, fav.target_currency as CurrencyCode, amount);
  };
  const getCurrencySymbol = (code: string) => {
    const currency = currencies.find(c => c.code === code);
    return currency?.symbol || code;
  };
  const formatAmount = (num: number, decimals: number = 2) => {
    return num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };
  const getCurrencyClass = (code: string) => code.toLowerCase();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Currency Converter</h1>
        <p className="page-subtitle">Convert between major world currencies instantly</p>
      </div>
      <div className="converter-card card">
        <div className="converter-form">
          <div className="form-group">
            <label className="form-label">Amount</label>
            <div className="input-with-prefix">
              <span className="input-prefix">{getCurrencySymbol(sourceCurrency)}</span>
              <input
                type="text"
                className="form-input form-input-lg"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="Enter amount"
              />
            </div>
          </div>
          <div className="currency-row">
            <div className="form-group">
              <label className="form-label">From</label>
              <select
                className="form-select"
                value={sourceCurrency}
                onChange={(e) => handleSourceChange(e.target.value as CurrencyCode)}
              >
                {CURRENCY_OPTIONS.map(c => (
                  <option key={c} value={c}>{c} - {currencies.find(cur => cur.code === c)?.name || c}</option>
                ))}
              </select>
            </div>
            <button className={`swap-btn ${rotating ? 'rotating' : ''}`} onClick={handleSwap} title="Swap currencies">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 16V4M7 4L3 8M7 4l4 4M17 8v12M17 20l4-4M17 20l-4-4" />
              </svg>
            </button>
            <div className="form-group">
              <label className="form-label">To</label>
              <select
                className="form-select"
                value={targetCurrency}
                onChange={(e) => handleTargetChange(e.target.value as CurrencyCode)}
              >
                {CURRENCY_OPTIONS.map(c => (
                  <option key={c} value={c}>{c} - {currencies.find(cur => cur.code === c)?.name || c}</option>
                ))}
              </select>
            </div>
          </div>
          {calculating && (
            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <div className="loading-spinner" />
            </div>
          )}
          {result && !calculating && (
            <div className="result-display">
              <div className="result-amount">
                {getCurrencySymbol(result.target_currency)} {formatAmount(result.converted_amount)}
              </div>
              <div className="result-rate">
                1 {result.source_currency} = {result.exchange_rate.toFixed(4)} {result.target_currency}
              </div>
              <div className="result-actions">
                <button className="btn" onClick={handleSaveConversion} disabled={saving}>
                  {saving ? 'Saving...' : '💾 Save to History'}
                </button>
                <button className="btn" onClick={() => setShowFavoriteModal(true)}>
                  ⭐ Add to Favorites
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {favorites.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <h3 className="card-title">Quick Access Favorites</h3>
          </div>
          <div className="favorites-grid">
            {favorites.map(fav => (
              <div key={fav.id} className="favorite-card" onClick={() => handleUseFavorite(fav)}>
                <div className="favorite-card-header">
                  <div className="favorite-pair">
                    <span className={`currency-pill ${getCurrencyClass(fav.source_currency)}`}>{fav.source_currency}</span>
                    <span className="favorite-arrow">→</span>
                    <span className={`currency-pill ${getCurrencyClass(fav.target_currency)}`}>{fav.target_currency}</span>
                  </div>
                  <button
                    className="btn btn-icon btn-secondary favorite-delete"
                    onClick={(e) => handleDeleteFavorite(fav.id, e)}
                    title="Remove favorite"
                  >
                    ×
                  </button>
                </div>
                {fav.label && <div className="favorite-label">{fav.label}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
      {showFavoriteModal && (
        <div className="modal-overlay" onClick={() => setShowFavoriteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add to Favorites</h3>
              <button className="modal-close" onClick={() => setShowFavoriteModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>
                Adding <strong>{sourceCurrency}</strong> → <strong>{targetCurrency}</strong> to favorites
              </p>
              <div className="form-group">
                <label className="form-label">Label (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={favoriteLabel}
                  onChange={(e) => setFavoriteLabel(e.target.value)}
                  placeholder="e.g., Business Travel"
                  maxLength={50}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowFavoriteModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddFavorite}>Add Favorite</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}