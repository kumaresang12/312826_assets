import { useState } from 'react';
import { refresh_exchange_rates } from '../api-client';
import type { ExchangeRatesResponse } from '../types';
export default function RefreshPage() {
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [force, setForce] = useState(false);
  const [result, setResult] = useState<ExchangeRatesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await refresh_exchange_rates({ base_currency: baseCurrency, force });
      setResult(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <h1 className="page-title">Refresh Rates</h1>
      <div className="card">
        <div className="form-group">
          <label className="form-label">Base Currency</label>
          <input type="text" className="form-input" value={baseCurrency} onChange={(e) => setBaseCurrency(e.target.value)} maxLength={3} />
        </div>
        <div className="settings-item">
          <div>
            <div className="settings-label">Force Refresh</div>
            <div className="settings-desc">Bypass cache and fetch fresh rates</div>
          </div>
          <div className={`toggle ${force ? 'active' : ''}`} onClick={() => setForce(!force)} />
        </div>
        <button className="btn btn-primary" onClick={handleRefresh} disabled={loading} style={{ width: '100%', marginTop: '16px' }}>
          {loading ? <span className="loading-spinner" /> : 'Refresh Rates'}
        </button>
      </div>
      {error && <div className="warning-banner warning-critical">{error}</div>}
      {result && (
        <div className="card">
          <div style={{ marginBottom: '12px' }}>
            <span className={`freshness-badge freshness-${result.freshness_status}`}>{result.freshness_status}</span>
          </div>
          <div style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
            Fetched: {new Date(result.fetched_at).toLocaleString()}
          </div>
          <div style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
            Rates for: {result.base_currency}
          </div>
        </div>
      )}
    </div>
  );
}