import { useState, useEffect } from 'react';
import { get_currencies, get_exchange_rates, get_favorite_pairs, create_conversion, create_favorite_pair, delete_favorite_pair, refresh_exchange_rates } from '../api-client';
import type { CurrencyResponse, ExchangeRatesResponse, FavoritePairResponse, ConversionCreateRequest } from '../types';
export default function ConverterPage() {
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [rates, setRates] = useState<ExchangeRatesResponse | null>(null);
  const [favorites, setFavorites] = useState<FavoritePairResponse[]>([]);
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [amount, setAmount] = useState('1');
  const [convertedAmount, setConvertedAmount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const loadData = async () => {
    setLoading(true);
    try {
      const [currData, ratesData, favData] = await Promise.all([
        get_currencies({ is_active: true }),
        get_exchange_rates({ base_currency: 'USD' }),
        get_favorite_pairs()
      ]);
      setCurrencies(currData.items);
      setRates(ratesData);
      setFavorites(favData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  useEffect(() => {
    if (rates && amount) {
      const numAmount = parseFloat(amount);
      if (!isNaN(numAmount) && numAmount > 0) {
        const fromRate = rates.rates[fromCurrency] || 1;
        const toRate = rates.rates[toCurrency] || 1;
        const result = (numAmount / fromRate) * toRate;
        setConvertedAmount(result);
      } else {
        setConvertedAmount(null);
      }
    }
  }, [amount, fromCurrency, toCurrency, rates]);
  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await refresh_exchange_rates({ base_currency: 'USD', force: true });
      setRates(data);
      setToast('Rates refreshed!');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  };
  const handleConvert = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;
    setConverting(true);
    try {
      const req: ConversionCreateRequest = {
        from_currency: fromCurrency,
        to_currency: toCurrency,
        amount: numAmount
      };
      await create_conversion(req);
      setToast('Conversion saved!');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setConverting(false);
    }
  };
  const isFavorite = favorites.some((f) => f.from_currency === fromCurrency && f.to_currency === toCurrency);
  const currentFavorite = favorites.find((f) => f.from_currency === fromCurrency && f.to_currency === toCurrency);
  const handleToggleFavorite = async () => {
    try {
      if (isFavorite && currentFavorite) {
        await delete_favorite_pair(currentFavorite.id);
        setFavorites(favorites.filter((f) => f.id !== currentFavorite.id));
        setToast('Removed from favorites');
      } else {
        const newFav = await create_favorite_pair({ from_currency: fromCurrency, to_currency: toCurrency });
        setFavorites([...favorites, newFav]);
        setToast('Added to favorites');
      }
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleFavoriteClick = (fav: FavoritePairResponse) => {
    setFromCurrency(fav.from_currency);
    setToCurrency(fav.to_currency);
  };
  const getCurrency = (code: string) => currencies.find((c) => c.code === code);
  const filteredCurrencies = currencies.filter((c) =>
    c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
        <span className="loading-spinner" />
      </div>
    );
  }
  const fromCurr = getCurrency(fromCurrency);
  const toCurr = getCurrency(toCurrency);
  const exchangeRate = rates && rates.rates[toCurrency] && rates.rates[fromCurrency]
    ? (rates.rates[toCurrency] / rates.rates[fromCurrency])
    : null;
  return (
    <div>
      <div className="header-bar">
        <h1 className="page-title">Convert</h1>
        <button className="btn-icon" onClick={handleRefresh} disabled={refreshing}>
          {refreshing ? <span className="loading-spinner" /> : '🔄'}
        </button>
      </div>
      {rates && (rates.freshness_status === 'stale' || rates.freshness_status === 'critically_stale') && (
        <div className={`warning-banner ${rates.freshness_status === 'critically_stale' ? 'warning-critical' : 'warning-stale'}`}>
          ⚠️ Last updated: {rates.age_hours.toFixed(1)} hours ago
        </div>
      )}
      {error && <div className="warning-banner warning-critical">{error}</div>}
      {favorites.length > 0 && (
        <div className="favorites-section">
          <div className="favorites-title">⭐ Favorites</div>
          <div className="favorites-list">
            {favorites.map((fav) => (
              <button key={fav.id} className="favorite-chip" onClick={() => handleFavoriteClick(fav)}>
                {fav.from_currency} → {fav.to_currency}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="card">
        <div className="form-group">
          <label className="form-label">Amount</label>
          <input
            type="number"
            className="form-input form-input-lg"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min="0.01"
            step="any"
            placeholder="Enter amount"
          />
        </div>
        <div className="currency-selector" onClick={() => setShowFromPicker(true)}>
          <span className="currency-flag">{fromCurr?.flag_emoji || '💰'}</span>
          <div className="currency-info">
            <div className="currency-code">{fromCurrency}</div>
            <div className="currency-name">{fromCurr?.name || 'Select currency'}</div>
          </div>
          <span>▼</span>
        </div>
        <div className="swap-container">
          <button className="swap-btn" onClick={handleSwap}>⇅</button>
        </div>
        <div className="currency-selector" onClick={() => setShowToPicker(true)}>
          <span className="currency-flag">{toCurr?.flag_emoji || '💰'}</span>
          <div className="currency-info">
            <div className="currency-code">{toCurrency}</div>
            <div className="currency-name">{toCurr?.name || 'Select currency'}</div>
          </div>
          <span>▼</span>
        </div>
      </div>
      {convertedAmount !== null && (
        <div className="result-display">
          <div className="result-amount">
            {toCurr?.symbol || ''}{convertedAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
          </div>
          {exchangeRate && (
            <div className="result-rate">
              1 {fromCurrency} = {exchangeRate.toFixed(4)} {toCurrency}
            </div>
          )}
        </div>
      )}
      <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
        <button className={`star-btn ${isFavorite ? 'active' : ''}`} onClick={handleToggleFavorite}>
          {isFavorite ? '★' : '☆'}
        </button>
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleConvert} disabled={converting || !convertedAmount}>
          {converting ? <span className="loading-spinner" /> : 'Save Conversion'}
        </button>
      </div>
      {showFromPicker && (
        <div className="modal-overlay" onClick={() => setShowFromPicker(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Select Currency</span>
              <button className="modal-close" onClick={() => setShowFromPicker(false)}>×</button>
            </div>
            <div className="modal-body">
              <input
                type="text"
                className="search-input"
                placeholder="Search currencies..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {favorites.length > 0 && (
                <>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: '8px 0' }}>Favorites</div>
                  {favorites.map((fav) => {
                    const curr = getCurrency(fav.from_currency);
                    return (
                      <div
                        key={`fav-${fav.id}`}
                        className={`currency-list-item ${fromCurrency === fav.from_currency ? 'selected' : ''}`}
                        onClick={() => { setFromCurrency(fav.from_currency); setShowFromPicker(false); setSearchQuery(''); }}
                      >
                        <span style={{ fontSize: '24px' }}>{curr?.flag_emoji}</span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{fav.from_currency}</div>
                          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{curr?.name}</div>
                        </div>
                      </div>
                    );
                  })}
                  <div style={{ borderBottom: '1px solid var(--color-border)', margin: '12px 0' }} />
                </>
              )}
              {filteredCurrencies.map((c) => (
                <div
                  key={c.id}
                  className={`currency-list-item ${fromCurrency === c.code ? 'selected' : ''}`}
                  onClick={() => { setFromCurrency(c.code); setShowFromPicker(false); setSearchQuery(''); }}
                >
                  <span style={{ fontSize: '24px' }}>{c.flag_emoji}</span>
                  <div>
                    <div style={{ fontWeight: 600 }}>{c.code}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{c.name}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {showToPicker && (
        <div className="modal-overlay" onClick={() => setShowToPicker(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Select Currency</span>
              <button className="modal-close" onClick={() => setShowToPicker(false)}>×</button>
            </div>
            <div className="modal-body">
              <input
                type="text"
                className="search-input"
                placeholder="Search currencies..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {filteredCurrencies.map((c) => (
                <div
                  key={c.id}
                  className={`currency-list-item ${toCurrency === c.code ? 'selected' : ''}`}
                  onClick={() => { setToCurrency(c.code); setShowToPicker(false); setSearchQuery(''); }}
                >
                  <span style={{ fontSize: '24px' }}>{c.flag_emoji}</span>
                  <div>
                    <div style={{ fontWeight: 600 }}>{c.code}</div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{c.name}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}