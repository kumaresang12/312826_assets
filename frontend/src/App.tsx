import { useState, useEffect, useRef } from 'react';
import { ArrowUpDown, RefreshCw, WifiOff, AlertCircle } from 'lucide-react';
import { getRate } from './api-client';
import type { Currency, ConversionState, PersistedData } from './types';

const STORAGE_KEY = 'aud-inr-converter-v1';
const DEBOUNCE_MS = 300;
const MAX_VALUE = 999999999;

function App() {
  const [state, setState] = useState<ConversionState>({
    amount: '',
    fromCurrency: 'AUD',
    toCurrency: 'INR',
    convertedAmount: null,
    rate: null,
    lastUpdated: null,
    isLoading: true,
    isOffline: false,
    error: null,
    rateSource: null,
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load persisted data on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data: PersistedData = JSON.parse(stored);
        setState(prev => ({
          ...prev,
          amount: data.lastAmount || '',
          fromCurrency: data.lastDirection === 'INR_TO_AUD' ? 'INR' : 'AUD',
          toCurrency: data.lastDirection === 'INR_TO_AUD' ? 'AUD' : 'INR',
        }));
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  // Persist data when state changes
  useEffect(() => {
    try {
      const data: PersistedData = {
        lastAmount: state.amount,
        lastDirection: state.fromCurrency === 'AUD' ? 'AUD_TO_INR' : 'INR_TO_AUD',
        cachedRate: state.rate && state.lastUpdated ? {
          rate: state.rate,
          timestamp: state.lastUpdated.toISOString(),
        } : null,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore localStorage errors
    }
  }, [state.amount, state.fromCurrency, state.rate, state.lastUpdated]);

  // Fetch rate on mount and set up online/offline listeners
  useEffect(() => {
    const handleOnline = () => {
      setState(prev => ({ ...prev, isOffline: false }));
      fetchRate();
    };

    const handleOffline = () => {
      setState(prev => ({ ...prev, isOffline: true }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial fetch
    fetchRate();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Convert when rate or amount changes
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      performConversion();
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [state.amount, state.fromCurrency, state.toCurrency, state.rate]);

  const fetchRate = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const response = await getRate();
      if (response.success) {
        setState(prev => ({
          ...prev,
          rate: response.data.rate,
          lastUpdated: new Date(response.data.lastUpdated),
          isLoading: false,
          isOffline: false,
          error: null,
          rateSource: response.data.source,
        }));
      }
    } catch (error) {
      // Try to use cached rate
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const data: PersistedData = JSON.parse(stored);
          if (data.cachedRate) {
            setState(prev => ({
              ...prev,
              rate: data.cachedRate!.rate,
              lastUpdated: new Date(data.cachedRate!.timestamp),
              isLoading: false,
              isOffline: true,
              error: null,
              rateSource: 'cached',
            }));
            return;
          }
        }
      } catch {
        // Ignore localStorage errors
      }

      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Unable to fetch exchange rate. Please check your connection.',
      }));
    }
  };

  const handleRefresh = async () => {
    // Rate limit to 1 refresh per minute
    if (lastRefreshTime) {
      const elapsed = Date.now() - lastRefreshTime.getTime();
      if (elapsed < 60000) {
        return;
      }
    }

    setIsRefreshing(true);
    setLastRefreshTime(new Date());
    await fetchRate();
    setIsRefreshing(false);
  };

  const performConversion = () => {
    const amount = parseFloat(state.amount);
    
    if (!state.rate || isNaN(amount) || amount <= 0) {
      setState(prev => ({ ...prev, convertedAmount: null }));
      return;
    }

    let converted: number;
    if (state.fromCurrency === 'AUD') {
      converted = amount * state.rate;
    } else {
      converted = amount / state.rate;
    }

    setState(prev => ({ ...prev, convertedAmount: Math.round(converted * 100) / 100 }));
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    // Allow only valid numeric input
    value = value.replace(/[^0-9.]/g, '');
    
    // Handle multiple decimal points
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    
    // Limit to 2 decimal places
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].slice(0, 2);
    }

    // Cap at max value
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > MAX_VALUE) {
      value = MAX_VALUE.toString();
    }

    // Remove leading zeros (except for "0." case)
    if (value.length > 1 && value.startsWith('0') && !value.startsWith('0.')) {
      value = value.replace(/^0+/, '');
    }

    setState(prev => ({ ...prev, amount: value }));
  };

  const handleSwap = () => {
    setState(prev => ({
      ...prev,
      fromCurrency: prev.toCurrency,
      toCurrency: prev.fromCurrency,
      amount: prev.convertedAmount !== null ? formatNumber(prev.convertedAmount) : '',
      convertedAmount: prev.amount ? parseFloat(prev.amount) : null,
    }));
  };

  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatDisplayAmount = (num: number | null): string => {
    if (num === null) return '0.00';
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const getTimeAgo = (date: Date | null): string => {
    if (!date) return '';
    
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins === 1) return '1 minute ago';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours === 1) return '1 hour ago';
    if (diffHours < 24) return `${diffHours} hours ago`;
    
    return 'Over a day ago';
  };

  const getCurrencySymbol = (currency: Currency): string => {
    return currency === 'AUD' ? 'A$' : '₹';
  };

  const getCurrencyFlag = (currency: Currency): string => {
    return currency === 'AUD' ? '🇦🇺' : '🇮🇳';
  };

  const canRefresh = !lastRefreshTime || (Date.now() - lastRefreshTime.getTime()) >= 60000;

  return (
    <div className="app">
      <div className="container">
        {/* Header */}
        <header className="header">
          <h1 className="header-title">AUD ↔ INR Converter</h1>
          {state.isOffline && (
            <div className="offline-banner">
              <WifiOff size={16} />
              <span>Offline - using cached rate</span>
            </div>
          )}
        </header>

        {/* Error State */}
        {state.error && (
          <div className="error-banner">
            <AlertCircle size={18} />
            <span>{state.error}</span>
          </div>
        )}

        {/* Converter Card */}
        <main className="converter-card">
          {/* From Currency */}
          <div className="currency-section">
            <div className="currency-header">
              <span className="currency-flag">{getCurrencyFlag(state.fromCurrency)}</span>
              <span className="currency-code">{state.fromCurrency}</span>
            </div>
            <div className="input-wrapper">
              <span className="currency-symbol">{getCurrencySymbol(state.fromCurrency)}</span>
              <input
                type="text"
                inputMode="decimal"
                className="amount-input"
                value={state.amount}
                onChange={handleAmountChange}
                placeholder="0.00"
                aria-label={`Amount in ${state.fromCurrency}`}
              />
            </div>
          </div>

          {/* Swap Button */}
          <button
            className="swap-button"
            onClick={handleSwap}
            aria-label="Swap currencies"
            disabled={state.isLoading}
          >
            <ArrowUpDown size={24} />
          </button>

          {/* To Currency */}
          <div className="currency-section result-section">
            <div className="currency-header">
              <span className="currency-flag">{getCurrencyFlag(state.toCurrency)}</span>
              <span className="currency-code">{state.toCurrency}</span>
            </div>
            <div className="result-wrapper">
              <span className="currency-symbol">{getCurrencySymbol(state.toCurrency)}</span>
              <span className="result-amount">
                {state.isLoading ? '...' : formatDisplayAmount(state.convertedAmount)}
              </span>
            </div>
          </div>
        </main>

        {/* Rate Info */}
        <div className="rate-info">
          {state.rate !== null && (
            <>
              <div className="rate-display">
                <span className="rate-text">1 AUD = {state.rate.toFixed(2)} INR</span>
                {state.rateSource === 'cached' && (
                  <span className="rate-badge">cached</span>
                )}
              </div>
              <div className="rate-timestamp">
                <span className="timestamp-text">Updated {getTimeAgo(state.lastUpdated)}</span>
                <button
                  className={`refresh-button ${isRefreshing ? 'refreshing' : ''} ${!canRefresh ? 'disabled' : ''}`}
                  onClick={handleRefresh}
                  disabled={isRefreshing || !canRefresh}
                  aria-label="Refresh exchange rate"
                  title={canRefresh ? 'Refresh rate' : 'Wait 1 minute between refreshes'}
                >
                  <RefreshCw size={18} className={isRefreshing ? 'spin' : ''} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <footer className="footer">
          <p>Quick, accurate conversions for travelers & students</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
