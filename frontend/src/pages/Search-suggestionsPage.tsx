import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_search_suggestions } from '../api-client';

export default function SearchSuggestionsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q && q.length >= 2) {
      setLoading(true);
      get_search_suggestions(q)
        .then(setSuggestions)
        .catch(() => setSuggestions([]))
        .finally(() => setLoading(false));
    }
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/products?search=${encodeURIComponent(query)}`);
  };

  return (
    <div className="card">
      <h2 className="card-title" style={{ marginBottom: '1.5rem' }}>Search Suggestions</h2>
      <form onSubmit={handleSearch} style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <input type="text" className="form-input" placeholder="Search products..."
            value={query} onChange={(e) => setQuery(e.target.value)} style={{ flex: 1 }} />
          <button type="submit" className="btn btn-primary">Search</button>
        </div>
      </form>
      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : suggestions.length > 0 ? (
        <ul style={{ listStyle: 'none' }}>
          {suggestions.map((s, i) => (
            <li key={i} style={{ padding: '0.75rem', borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }}
              onClick={() => navigate(`/products?search=${encodeURIComponent(s)}`)}>
              🔍 {s}
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <div className="empty-state-title">No suggestions</div>
          <p>Type at least 2 characters to see suggestions</p>
        </div>
      )}
    </div>
  );
}