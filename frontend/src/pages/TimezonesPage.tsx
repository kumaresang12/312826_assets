import React, { useState, useEffect, useCallback } from 'react';
import { get_timezones } from '../api-client';
export default function TimezonesPage() {
  const [timezones, setTimezones] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTimezones = useCallback(async (searchTerm?: string) => {
    try {
      setLoading(true);
      const data = await get_timezones(searchTerm);
      setTimezones(data.timezones);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadTimezones();
  }, [loadTimezones]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      loadTimezones(search || undefined);
    }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [search]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Timezones</h1>
        <p className="page-subtitle">Browse all valid IANA timezone identifiers</p>
      </div>
      <div className="card">
        <div className="search-bar">
          <input
            type="text"
            className="input search-input"
            placeholder="Search timezones..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {error && <div className="error-message">{error}</div>}
        {loading && (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <span className="loading-spinner"></span>
          </div>
        )}
        {!loading && timezones.length === 0 && (
          <div className="empty-state">
            <p>No timezones found.</p>
          </div>
        )}
        {!loading && timezones.length > 0 && (
          <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {timezones.map((tz) => (
                <li key={tz} style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--gray-100)', fontSize: '0.875rem' }}>
                  {tz}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div style={{ marginTop: '1rem', fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
          Showing {timezones.length} timezone{timezones.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}