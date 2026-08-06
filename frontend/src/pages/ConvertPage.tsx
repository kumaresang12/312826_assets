import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_currencies, convert_currency, get_favorite_pairs, create_favorite_pair } from '../api-client';
import type { CurrencyResponse, ConversionResponse, FavoritePairResponse } from '../types';

export default function ConvertPage() {
  const [searchParams] = useSearchParams();
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [favorites, setFavorites] = useState<FavoritePairResponse[]>([]);
  const [sourceCurrency, setSourceCurrency] = useState(searchParams.get('source') || 'USD');
  const [targetCurrency, setTargetCurrency] = useState(searchParams.get('target') || 'EUR');
  const [amount, setAmount] = useState(searchParams.get('amount') || '100');
  const [result, setResult] = useState<ConversionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [curr, favs] = await Promise.all([get_currencies(), get_favorite_pairs()]);
        setCurrencies(curr);
        setFavorites(favs);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const doConvert = useCallback(async (src: string, tgt: string, amt: string) => {
    const numAmount = parseFloat(amt);
    if (isNaN(numAmount) || numAmount <= 0) {
      setResult(null);
      return;
    }
    setConverting(true);
    setError(null);
    try {
      const res = await convert_currency({
        source_currency: src,
        target_currency: tgt,
        amount: numAmount,
        save_to_history: true
      });
      setResult(res);
    } catch (e) {
      setError((e as Error).message);
      setResult(null);
    } finally {
      setConverting(false);
    }
  }, []);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      doConvert(sourceCurrency, targetCurrency, amount);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [sourceCurrency, targetCurrency, amount, doConvert]);

  const handleSwap = () => {
    const tmp = sourceCurrency;
    setSourceCurrency(targetCurrency);
    setTargetCurrency(tmp);
  };

  const handleAddFavorite = async () => {
    try {
      const newFav = await create_favorite_pair({
        source_currency: sourceCurrency,
        target_currency: targetCurrency
      });
      setFavorites([...favorites, newFav]);
      setToast('Added to favorites!');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleFavoriteClick = (pair: FavoritePairResponse) => {
    setSourceCurrency(pair.source_currency);
    setTargetCurrency(pair.target_currency);
  };

  const formatCurrency = (code: string) => {
    const curr = currencies.find(c => c.code === code);
    return curr ? `${curr.flag_emoji || ''} ${code}` : code;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });
  };

  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Currency Converter</h1></div>
        <div className="card converter-card">
          <div className="loading"><div className="spinner" /></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Currency Converter</h1></div>
      {favorites.length > 0 && (
        <div className="favorites-chips">
          {favorites.slice(0, 6).map(pair => (
            <button
              key={pair.id}
              className="favorite-chip"
              onClick={() => handleFavoriteClick(pair)}
            >
              {pair.label || `${formatCurrency(pair.source_currency)} → ${formatCurrency(pair.target_currency)}`}
            </button>
          ))}
        </div>
      )}
      <div className="card converter-card">
        <div className="converter-inputs">
          <div className="currency-row">
            <div className="currency-select">
              <label className="form-label">From</label>
              <select
                className="form-select"
                value={sourceCurrency}
                onChange={e => setSourceCurrency(e.target.value)}
              >
                {currencies.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.flag_emoji} {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button className="swap-btn" onClick={handleSwap} title="Swap currencies">↔️</button>
            <div className="currency-select">
              <label className="form-label">To</label>
              <select
                className="form-select"
                value={targetCurrency}
                onChange={e => setTargetCurrency(e.target.value)}
              >
                {currencies.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.flag_emoji} {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Amount</label>
            <input
              type="number"
              className={`form-input ${error ? 'error' : ''}`}
              value={amount}
              onChange={e => setAmount(e.target.value)}
              min="0.01"
              step="0.01"
              placeholder="Enter amount"
            />
            {error && <div className="error-text">{error}</div>}
          </div>
        </div>
        {converting && (
          <div style={{ textAlign: 'center', padding: '1rem' }}>
            <div className="spinner" style={{ margin: '0 auto' }} />
          </div>
        )}
        {result && !converting && (
          <div className="result-card">
            <div className="result-amount">
              {result.target_amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {result.target_currency}
            </div>
            <div className="result-rate">
              1 {result.source_currency} = {result.exchange_rate.toFixed(6)} {result.target_currency}
            </div>
            {result.inverse_rate && (
              <div className="result-rate-inverse">
                1 {result.target_currency} = {result.inverse_rate.toFixed(6)} {result.source_currency}
              </div>
            )}
            <div className="result-meta">
              <span>Last updated: {formatDate(result.converted_at)}</span>
              {result.rate_source && (
                <span className={`pill pill-${result.rate_source}`}>{result.rate_source}</span>
              )}
            </div>
            <div className="quick-actions">
              <button className="btn btn-secondary btn-sm" onClick={handleAddFavorite}>
                ⭐ Add to Favorites
              </button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}