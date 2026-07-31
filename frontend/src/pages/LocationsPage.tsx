import React, { useState, useEffect, useCallback } from 'react';
import { get_locations } from '../api-client';
import type { LocationResponse, LocationListParams } from '../types';
function getBusinessStatus(timezone: string, referenceDate: Date): 'open' | 'soon' | 'closed' {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: 'numeric', hour12: false });
    const hour = parseInt(formatter.format(referenceDate), 10);
    if (hour >= 9 && hour < 17) return 'open';
    if (hour === 8 || hour === 17) return 'soon';
    return 'closed';
  } catch {
    return 'closed';
  }
}
function formatTimeInTimezone(timezone: string, referenceDate: Date, is24h: boolean): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: !is24h,
    }).format(referenceDate);
  } catch {
    return '--:--';
  }
}
function getDateInTimezone(timezone: string, date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short', month: 'short', day: 'numeric' }).format(date);
  } catch {
    return '';
  }
}
function getDateDifference(timezone: string, referenceDate: Date, localTimezone: string): string | null {
  try {
    const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: localTimezone }).format(referenceDate);
    const targetDate = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(referenceDate);
    if (localDate < targetDate) return 'Next day';
    if (localDate > targetDate) return 'Previous day';
    return null;
  } catch {
    return null;
  }
}
export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [referenceTime, setReferenceTime] = useState<Date>(new Date());
  const [is24h, setIs24h] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('favorite-locations');
    return saved ? JSON.parse(saved) : [];
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const localTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const loadLocations = useCallback(async (params: LocationListParams) => {
    try {
      setLoading(true);
      const data = await get_locations(params);
      setLocations(data.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadLocations({});
  }, [loadLocations]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      loadLocations({ search: search || undefined });
    }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [search]);
  useEffect(() => {
    localStorage.setItem('favorite-locations', JSON.stringify(favorites));
  }, [favorites]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };
  const copyTime = (timezone: string, city: string) => {
    const time = formatTimeInTimezone(timezone, referenceTime, is24h);
    navigator.clipboard.writeText(`${city}: ${time}`);
    setToast('Copied!');
  };
  const handleRefresh = () => {
    setReferenceTime(new Date());
    loadLocations({ search: search || undefined });
  };
  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value) {
      setReferenceTime(new Date(value));
    }
  };
  const favoriteLocations = locations.filter((l) => favorites.includes(l.id));
  const otherLocations = locations.filter((l) => !favorites.includes(l.id));
  const formatDatetimeLocal = (date: Date): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };
  const renderCard = (location: LocationResponse) => {
    const isFav = favorites.includes(location.id);
    const businessStatus = getBusinessStatus(location.timezone, referenceTime);
    const dateDiff = getDateDifference(location.timezone, referenceTime, localTimezone);
    return (
      <div className="location-card" key={location.id}>
        <div className="location-card-header">
          <div>
            <div className="location-city">{location.city}</div>
            {location.label && <div className="location-label">{location.label}</div>}
          </div>
          <button className={`star-btn ${isFav ? 'active' : ''}`} onClick={() => toggleFavorite(location.id)}>
            {isFav ? '★' : '☆'}
          </button>
        </div>
        <div className="location-time">
          {formatTimeInTimezone(location.timezone, referenceTime, is24h)}
        </div>
        <div className="location-timezone">
          <span>{location.timezone}</span>
          <span>({location.utc_offset})</span>
          {location.is_dst && <span className="badge badge-warning">DST</span>}
        </div>
        {dateDiff && <span className="date-badge">{dateDiff}</span>}
        <div className="location-meta">
          <div className={`business-indicator ${businessStatus}`} title={businessStatus === 'open' ? 'Business hours' : businessStatus === 'soon' ? 'Within 1 hour' : 'Outside business hours'}></div>
          <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{getDateInTimezone(location.timezone, referenceTime)}</span>
          <button className="copy-btn" onClick={() => copyTime(location.timezone, location.city)} title="Copy time">
            📋
          </button>
        </div>
      </div>
    );
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Time Converter</h1>
        <p className="page-subtitle">View team locations across different timezones</p>
      </div>
      <div className="time-controls">
        <div className="time-input-wrapper">
          <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Reference Time:</label>
          <input
            type="datetime-local"
            className="input"
            value={formatDatetimeLocal(referenceTime)}
            onChange={handleTimeChange}
            style={{ width: 'auto' }}
          />
        </div>
        <div className="format-toggle">
          <button className={!is24h ? 'active' : ''} onClick={() => setIs24h(false)}>12h</button>
          <button className={is24h ? 'active' : ''} onClick={() => setIs24h(true)}>24h</button>
        </div>
        <button className="btn btn-secondary" onClick={handleRefresh}>🔄 Refresh</button>
      </div>
      <div className="search-bar">
        <input
          type="text"
          className="input search-input"
          placeholder="Search city or timezone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading && (
        <div className="location-cards">
          {[1, 2, 3].map((i) => (
            <div key={i} className="location-card">
              <div className="skeleton" style={{ height: '1.5rem', width: '60%', marginBottom: '0.5rem' }}></div>
              <div className="skeleton" style={{ height: '2.5rem', width: '50%', marginBottom: '0.5rem' }}></div>
              <div className="skeleton" style={{ height: '1rem', width: '80%' }}></div>
            </div>
          ))}
        </div>
      )}
      {!loading && favoriteLocations.length > 0 && (
        <div className="favorites-section">
          <h2 className="section-title">⭐ Favorites</h2>
          <div className="location-cards">
            {favoriteLocations.map(renderCard)}
          </div>
        </div>
      )}
      {!loading && favoriteLocations.length === 0 && locations.length > 0 && (
        <div className="favorites-section">
          <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', color: 'var(--gray-500)', fontSize: '0.875rem' }}>
            ⭐ Star locations to add them to your favorites
          </div>
        </div>
      )}
      {!loading && otherLocations.length > 0 && (
        <div>
          <h2 className="section-title">🌍 All Locations</h2>
          <div className="location-cards">
            {otherLocations.map(renderCard)}
          </div>
        </div>
      )}
      {!loading && locations.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🌍</div>
          <p>No team locations found.</p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Admin can add locations.</p>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}