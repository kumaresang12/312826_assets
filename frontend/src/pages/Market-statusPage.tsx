import { useState, useEffect } from 'react';
import { get_market_status } from '../api-client';
import type { MarketStatus } from '../types';

export default function MarketStatusPage() {
  const [marketStatus, setMarketStatus] = useState<MarketStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const loadMarketStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_market_status();
      setMarketStatus(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketStatus();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      loadMarketStatus();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const getStatusClass = (state: string) => {
    switch (state) {
      case 'OPEN':
        return 'status-open';
      case 'CLOSED':
        return 'status-closed';
      case 'PRE_MARKET':
        return 'status-pre-market';
      case 'AFTER_HOURS':
        return 'status-after-hours';
      default:
        return '';
    }
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Market Status</h1>
        <p className="page-description">Current NYSE trading status and hours</p>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button className="btn btn-primary" onClick={loadMarketStatus} disabled={loading}>
            {loading ? (
              <>
                <div className="loading-spinner"></div> Refreshing...
              </>
            ) : (
              'Refresh'
            )}
          </button>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (30s)
          </label>
        </div>
      </div>

      {error ? (
        <div className="card">
          <p>Error: {error}</p>
          <button className="btn btn-primary" onClick={loadMarketStatus}>
            Try Again
          </button>
        </div>
      ) : marketStatus ? (
        <div className="quote-grid">
          <div className="quote-card">
            <div className="quote-label">Market Status</div>
            <div className="quote-value">
              <span className={`status-pill ${getStatusClass(marketStatus.market_state)}`}>
                {marketStatus.market_state.replace('_', ' ')}
              </span>
            </div>
          </div>
          
          <div className="quote-card">
            <div className="quote-label">Is Open</div>
            <div className="quote-value">
              <span className={`status-pill ${marketStatus.is_open ? 'status-open' : 'status-closed'}`}>
                {marketStatus.is_open ? 'YES' : 'NO'}
              </span>
            </div>
          </div>
          
          <div className="quote-card">
            <div className="quote-label">Current Time</div>
            <div className="quote-value">{formatDateTime(marketStatus.current_time)}</div>
          </div>
          
          <div className="quote-card">
            <div className="quote-label">Next Open</div>
            <div className="quote-value">{formatDateTime(marketStatus.next_open)}</div>
          </div>
          
          <div className="quote-card">
            <div className="quote-label">Next Close</div>
            <div className="quote-value">{formatDateTime(marketStatus.next_close)}</div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="loading-spinner"></div> Loading market status...
        </div>
      )}
    </div>
  );
}