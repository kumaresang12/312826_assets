import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_stock_quote, add_to_watchlist } from '../api-client';
import type { StockQuote } from '../types';

export default function QuotePage() {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingToWatchlist, setAddingToWatchlist] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!ticker) return;
    
    const loadQuote = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_stock_quote(ticker);
        setQuote(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadQuote();
  }, [ticker]);

  const handleAddToWatchlist = async () => {
    if (!ticker) return;
    
    setAddingToWatchlist(true);
    try {
      await add_to_watchlist({ ticker });
      setToast(`${ticker} added to watchlist`);
      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      setToast(`Error: ${(error as Error).message}`);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setAddingToWatchlist(false);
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

  const formatPercent = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Loading Quote...</h1>
        </div>
        <div className="card">
          <div className="loading-spinner"></div> Loading stock data...
        </div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Quote Not Found</h1>
        </div>
        <div className="card">
          <p>Error: {error || 'Quote not found'}</p>
          <button className="btn btn-primary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{quote.symbol} - {quote.name}</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button className="btn btn-primary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <button 
            className="btn btn-success" 
            onClick={handleAddToWatchlist}
            disabled={addingToWatchlist}
          >
            {addingToWatchlist ? (
              <>
                <div className="loading-spinner"></div> Adding...
              </>
            ) : (
              'Add to Watchlist'
            )}
          </button>
        </div>
      </div>

      <div className="quote-grid">
        <div className="quote-card">
          <div className="quote-label">Current Price</div>
          <div className="quote-value">{formatCurrency(quote.current_price)}</div>
        </div>
        
        <div className="quote-card">
          <div className="quote-label">Change</div>
          <div className={`quote-value ${quote.change >= 0 ? 'price-positive' : 'price-negative'}`}>
            {quote.change >= 0 ? '+' : ''}{formatCurrency(quote.change)}
          </div>
        </div>
        
        <div className="quote-card">
          <div className="quote-label">Change %</div>
          <div className={`quote-value ${quote.change_percent >= 0 ? 'price-positive' : 'price-negative'}`}>
            {formatPercent(quote.change_percent)}
          </div>
        </div>
        
        <div className="quote-card">
          <div className="quote-label">Market Cap</div>
          <div className="quote-value">{formatNumber(quote.market_cap)}</div>
        </div>
        
        <div className="quote-card">
          <div className="quote-label">P/E Ratio</div>
          <div className="quote-value">{quote.pe_ratio ? quote.pe_ratio.toFixed(2) : 'N/A'}</div>
        </div>
        
        <div className="quote-card">
          <div className="quote-label">52W High</div>
          <div className="quote-value">{formatCurrency(quote.week_52_high)}</div>
        </div>
        
        <div className="quote-card">
          <div className="quote-label">52W Low</div>
          <div className="quote-value">{formatCurrency(quote.week_52_low)}</div>
        </div>
        
        <div className="quote-card">
          <div className="quote-label">Volume</div>
          <div className="quote-value">{formatNumber(quote.volume)}</div>
        </div>
      </div>

      <div className="card">
        <div className="quote-label">Last Updated</div>
        <div className="quote-value">
          {new Date(quote.last_updated).toLocaleString()}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}