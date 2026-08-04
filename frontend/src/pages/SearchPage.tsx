import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { search_tickers, add_to_watchlist } from '../api-client';
import type { TickerSearchResult } from '../types';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TickerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [addingToWatchlist, setAddingToWatchlist] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (query.length === 0) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    if (query.length > 5) return;

    const searchTimeout = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await search_tickers(query, 10);
        setResults(data.results);
        setShowDropdown(true);
      } catch (error) {
        console.error('Search error:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query]);

  const handleResultClick = (ticker: string) => {
    navigate(`/quote/${ticker}`);
  };

  const handleAddToWatchlist = async (ticker: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setAddingToWatchlist(ticker);
    try {
      await add_to_watchlist({ ticker });
      setToast(`${ticker} added to watchlist`);
      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      setToast(`Error: ${(error as Error).message}`);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setAddingToWatchlist(null);
    }
  };

  const formatPrice = (change: number) => {
    return change >= 0 ? 'price-positive' : 'price-negative';
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Stock Search</h1>
        <p className="page-description">Search for NYSE and NASDAQ stock tickers</p>
      </div>

      <div className="search-container">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          placeholder="Enter ticker symbol (1-5 characters)"
          className="search-input"
          maxLength={5}
        />
        
        {showDropdown && (
          <div className="autocomplete-dropdown">
            {loading ? (
              <div className="autocomplete-item">
                <div className="loading-spinner"></div> Searching...
              </div>
            ) : results.length > 0 ? (
              results.map((result) => (
                <div
                  key={result.symbol}
                  className="autocomplete-item"
                  onClick={() => handleResultClick(result.symbol)}
                >
                  <div className="ticker-symbol">{result.symbol}</div>
                  <div className="ticker-name">{result.name}</div>
                  <div className="ticker-exchange">{result.exchange}</div>
                  {result.sector && <div className="ticker-name">{result.sector}</div>}
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: '0.5rem' }}
                    onClick={(e) => handleAddToWatchlist(result.symbol, e)}
                    disabled={addingToWatchlist === result.symbol}
                  >
                    {addingToWatchlist === result.symbol ? (
                      <>
                        <div className="loading-spinner"></div> Adding...
                      </>
                    ) : (
                      'Add to Watchlist'
                    )}
                  </button>
                </div>
              ))
            ) : (
              <div className="autocomplete-item">No results found</div>
            )}
          </div>
        )}
      </div>

      {query.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-title">Start typing to search for stocks</div>
          <p>Enter 1-5 characters to search NYSE and NASDAQ tickers</p>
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