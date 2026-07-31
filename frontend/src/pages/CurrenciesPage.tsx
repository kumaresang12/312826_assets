import { useState, useEffect } from 'react';
import { get_currencies } from '../api-client';
import type { CurrencyResponse, CurrencyListParams } from '../types';
export default function CurrenciesPage() {
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CurrencyListParams>({});
  const loadCurrencies = async (params: CurrencyListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_currencies(params);
      setCurrencies(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCurrencies(filters);
  }, [filters]);
  return (
    <div>
      <h1 className="page-title">Currencies</h1>
      <div className="filters-panel">
        <input
          type="text"
          className="form-input filter-select"
          placeholder="Search currencies..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="form-select filter-select"
          value={filters.is_active === undefined ? '' : String(filters.is_active)}
          onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {loading && <div className="loading-spinner" />}
      {error && <div className="warning-banner warning-critical">{error}</div>}
      {!loading && !error && currencies.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">💰</div>
          <p className="empty-text">No currencies found</p>
        </div>
      )}
      {!loading && currencies.map((c) => (
        <div key={c.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '32px' }}>{c.flag_emoji}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>{c.code} - {c.name}</div>
            <div style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
              Symbol: {c.symbol} | Decimals: {c.decimal_places}
            </div>
          </div>
          <span className={`freshness-badge ${c.is_active ? 'freshness-fresh' : 'freshness-critically_stale'}`}>
            {c.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      ))}
    </div>
  );
}