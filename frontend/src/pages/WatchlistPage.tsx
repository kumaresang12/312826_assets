import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_watchlist, remove_from_watchlist } from '../api-client';
import DataTable from '../components/DataTable';
import type { WatchlistItem } from '../types';
import type { Column } from '../components/DataTable';

export default function WatchlistPage() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingTicker, setRemovingTicker] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadWatchlist = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_watchlist();
      setWatchlist(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWatchlist();
  }, []);

  const handleRemove = async (ticker: string) => {
    if (!window.confirm(`Remove ${ticker} from watchlist?`)) return;
    
    setRemovingTicker(ticker);
    try {
      await remove_from_watchlist(ticker);
      setWatchlist(prev => prev.filter(item => item.ticker !== ticker));
      setToast(`${ticker} removed from watchlist`);
      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      setToast(`Error: ${(error as Error).message}`);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setRemovingTicker(null);
    }
  };

  const formatCurrency = (value: number | null) => {
    if (value === null) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const formatNumber = (value: number | null) => {
    if (value === null) return 'N/A';
    return new Intl.NumberFormat('en-US').format(value);
  };

  const columns: Column<WatchlistItem>[] = [
    {
      key: 'ticker',
      header: 'Symbol',
      render: (value, row) => (
        <button
          className="btn btn-primary btn-sm"
          onClick={() => navigate(`/quote/${row.ticker}`)}
        >
          {String(value)}
        </button>
      ),
    },
    {
      key: 'quote',
      header: 'Name',
      render: (value) => (value as any).name,
    },
    {
      key: 'quote',
      header: 'Price',
      render: (value) => formatCurrency((value as any).current_price),
    },
    {
      key: 'quote',
      header: 'Change',
      render: (value) => {
        const change = (value as any).change;
        return (
          <span className={change >= 0 ? 'price-positive' : 'price-negative'}>
            {change >= 0 ? '+' : ''}{formatCurrency(change)}
          </span>
        );
      },
    },
    {
      key: 'quote',
      header: 'Change %',
      render: (value) => {
        const changePercent = (value as any).change_percent;
        return (
          <span className={changePercent >= 0 ? 'price-positive' : 'price-negative'}>
            {changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%
          </span>
        );
      },
    },
    {
      key: 'quote',
      header: 'Market Cap',
      render: (value) => formatNumber((value as any).market_cap),
    },
    {
      key: 'ticker',
      header: 'Actions',
      render: (value) => (
        <button
          className="btn btn-danger btn-sm"
          onClick={() => handleRemove(String(value))}
          disabled={removingTicker === String(value)}
        >
          {removingTicker === String(value) ? (
            <>
              <div className="loading-spinner"></div> Removing...
            </>
          ) : (
            'Remove'
          )}
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Watchlist</h1>
        <p className="page-description">Your saved stock tickers with live quotes</p>
        <button className="btn btn-primary" onClick={loadWatchlist} disabled={loading}>
          {loading ? (
            <>
              <div className="loading-spinner"></div> Refreshing...
            </>
          ) : (
            'Refresh'
          )}
        </button>
      </div>

      {error ? (
        <div className="card">
          <p>Error: {error}</p>
          <button className="btn btn-primary" onClick={loadWatchlist}>
            Try Again
          </button>
        </div>
      ) : watchlist.length === 0 && !loading ? (
        <div className="empty-state">
          <div className="empty-state-title">No stocks in watchlist</div>
          <p>Search for stocks and add them to your watchlist</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Search Stocks
          </button>
        </div>
      ) : (
        <div className="card">
          <DataTable data={watchlist} columns={columns} />
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}