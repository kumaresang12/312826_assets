import { useState, useEffect } from 'react';
import { get_exchange_rates, refresh_exchange_rates, get_currencies } from '../api-client';
import type { ExchangeRatesResponse, CurrencyResponse } from '../types';
export default function ExchangeRatesPage() {
  const [rates, setRates] = useState<ExchangeRatesResponse | null>(null);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadRates = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_exchange_rates({ base_currency: baseCurrency });
      setRates(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadCurrencies = async () => {
    try {
      const data = await get_currencies({ is_active: true });
      setCurrencies(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadCurrencies();
  }, []);
  useEffect(() => {
    loadRates();
  }, [baseCurrency]);
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await refresh_exchange_rates({ base_currency: baseCurrency, force: true });
      setRates(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  };
  return (
    <div>
      <div className="header-bar">
        <h1 className="page-title">Exchange Rates</h1>
        <button className="btn btn-primary" onClick={handleRefresh} disabled={refreshing}>
          {refreshing ? <span className="loading-spinner" /> : '🔄'} Refresh
        </button>
      </div>
      <div className="card">
        <label className="form-label">Base Currency</label>
        <select className="form-select" value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)}>
          {currencies.map((c) => (
            <option key={c.id} value={c.code}>{c.flag_emoji} {c.code} - {c.name}</option>
          ))}
        </select>
      </div>
      {rates && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span className={`freshness-badge freshness-${rates.freshness_status}`}>
              {rates.freshness_status.replace('_', ' ')}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
              {rates.age_hours.toFixed(1)}h ago
            </span>
          </div>
          {Object.entries(rates.rates).map(([code, rate]) => (
            <div key={code} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
              <span>{code}</span>
              <span style={{ fontWeight: 600 }}>{Number(rate).toFixed(4)}</span>
            </div>
          ))}
        </div>
      )}
      {loading && <div className="loading-spinner" />}
      {error && <div className="warning-banner warning-critical">{error}</div>}
    </div>
  );
}