import { useState, useEffect } from 'react';
import { get_conversions, delete_conversion, get_currencies } from '../api-client';
import type { ConversionResponse, ConversionListParams, CurrencyResponse } from '../types';
export default function HistoryPage() {
  const [conversions, setConversions] = useState<ConversionResponse[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ConversionListParams>({ page: 1, page_size: 20 });
  const loadConversions = async (params: ConversionListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_conversions(params);
      setConversions(data.items);
      setTotal(data.total);
      setPage(data.page);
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
    loadConversions(filters);
  }, [filters]);
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this conversion from history?')) return;
    try {
      await delete_conversion(id);
      setToast('Conversion deleted');
      loadConversions(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const clearFilters = () => {
    setFilters({ page: 1, page_size: 20 });
  };
  const totalPages = Math.ceil(total / 20);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <h1 className="page-title">Conversion History</h1>
      <div className="card">
        <div className="filters-panel">
          <select
            className="form-select filter-select"
            value={filters.from_currency || ''}
            onChange={(e) => setFilters({ ...filters, from_currency: e.target.value || undefined, page: 1 })}
          >
            <option value="">From: All</option>
            {currencies.map((c) => (
              <option key={c.id} value={c.code}>{c.flag_emoji} {c.code}</option>
            ))}
          </select>
          <select
            className="form-select filter-select"
            value={filters.to_currency || ''}
            onChange={(e) => setFilters({ ...filters, to_currency: e.target.value || undefined, page: 1 })}
          >
            <option value="">To: All</option>
            {currencies.map((c) => (
              <option key={c.id} value={c.code}>{c.flag_emoji} {c.code}</option>
            ))}
          </select>
        </div>
        <div className="filters-panel">
          <input
            type="date"
            className="form-input filter-select"
            value={filters.from_date || ''}
            onChange={(e) => setFilters({ ...filters, from_date: e.target.value || undefined, page: 1 })}
          />
          <input
            type="date"
            className="form-input filter-select"
            value={filters.to_date || ''}
            onChange={(e) => setFilters({ ...filters, to_date: e.target.value || undefined, page: 1 })}
          />
          <button className="btn btn-secondary" onClick={clearFilters}>Clear</button>
        </div>
      </div>
      {loading && <div style={{ textAlign: 'center', padding: '20px' }}><span className="loading-spinner" /></div>}
      {error && <div className="warning-banner warning-critical">{error}</div>}
      {!loading && conversions.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <p className="empty-text">No conversions yet. Start converting currencies!</p>
        </div>
      )}
      {conversions.map((c) => (
        <div key={c.id} className="history-item">
          <div className="history-main">
            <div className="history-pair">{c.from_currency} → {c.to_currency}</div>
            <div className="history-amounts">
              {c.amount.toLocaleString()} → {c.converted_amount.toLocaleString()}
            </div>
          </div>
          <div className="history-meta">
            <div>{new Date(c.created_at).toLocaleDateString()}</div>
            <div className="history-icons">
              <span className={`freshness-badge freshness-${c.rate_freshness_status}`}>
                {c.rate_freshness_status === 'fresh' ? '✓' : c.rate_freshness_status === 'stale' ? '⚠️' : '❌'}
              </span>
              {c.was_offline && <span className="icon-offline" title="Converted offline">☁️</span>}
            </div>
          </div>
          <button className="delete-btn" onClick={() => handleDelete(c.id)}>🗑️</button>
        </div>
      ))}
      {totalPages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>←</button>
          <span style={{ padding: '8px 14px' }}>{page} / {totalPages}</span>
          <button className="page-btn" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>→</button>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}