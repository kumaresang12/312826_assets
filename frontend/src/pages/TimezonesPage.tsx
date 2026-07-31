import { useState, useEffect, useRef } from 'react';
import { list_timezones, list_favorites, create_conversion, create_favorite } from '../api-client';
import type { TimezoneResponse, FavoriteResponse, ConversionResponse, CreateConversionInput, DstResolution } from '../types';
import { REGION_OPTIONS, DST_RESOLUTION_OPTIONS } from '../types';
function getSessionId(): string {
  let id = localStorage.getItem('tz_session_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('tz_session_id', id);
  }
  return id;
}
export default function TimezonesPage() {
  const sessionId = getSessionId();
  const [sourceSearch, setSourceSearch] = useState('');
  const [targetSearch, setTargetSearch] = useState('');
  const [sourceRegion, setSourceRegion] = useState('');
  const [targetRegion, setTargetRegion] = useState('');
  const [sourceTimezones, setSourceTimezones] = useState<TimezoneResponse[]>([]);
  const [targetTimezones, setTargetTimezones] = useState<TimezoneResponse[]>([]);
  const [sourceLoading, setSourceLoading] = useState(false);
  const [targetLoading, setTargetLoading] = useState(false);
  const [sourceDropdownOpen, setSourceDropdownOpen] = useState(false);
  const [targetDropdownOpen, setTargetDropdownOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<TimezoneResponse | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<TimezoneResponse | null>(null);
  const [inputDatetime, setInputDatetime] = useState('');
  const [dstResolution, setDstResolution] = useState<DstResolution | null>(null);
  const [converting, setConverting] = useState(false);
  const [result, setResult] = useState<ConversionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<FavoriteResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const sourceDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const data = await list_favorites(sessionId);
        setFavorites(data.items);
      } catch (e) { console.error(e); }
    };
    loadFavorites();
  }, [sessionId]);
  useEffect(() => {
    if (sourceDebounce.current) clearTimeout(sourceDebounce.current);
    sourceDebounce.current = setTimeout(async () => {
      setSourceLoading(true);
      try {
        const data = await list_timezones({ search: sourceSearch, region: sourceRegion || undefined, limit: 20 });
        setSourceTimezones(data.items);
      } catch (e) { console.error(e); }
      setSourceLoading(false);
    }, 150);
    return () => { if (sourceDebounce.current) clearTimeout(sourceDebounce.current); };
  }, [sourceSearch, sourceRegion]);
  useEffect(() => {
    if (targetDebounce.current) clearTimeout(targetDebounce.current);
    targetDebounce.current = setTimeout(async () => {
      setTargetLoading(true);
      try {
        const data = await list_timezones({ search: targetSearch, region: targetRegion || undefined, limit: 20 });
        setTargetTimezones(data.items);
      } catch (e) { console.error(e); }
      setTargetLoading(false);
    }, 150);
    return () => { if (targetDebounce.current) clearTimeout(targetDebounce.current); };
  }, [targetSearch, targetRegion]);
  const handleSwap = () => {
    const tmp = selectedSource;
    setSelectedSource(selectedTarget);
    setSelectedTarget(tmp);
    setSourceSearch(selectedTarget?.display_name || '');
    setTargetSearch(tmp?.display_name || '');
  };
  const handleConvert = async () => {
    if (!selectedSource || !selectedTarget || !inputDatetime) {
      setError('Please fill in all required fields');
      return;
    }
    setConverting(true);
    setError(null);
    try {
      const payload: CreateConversionInput = {
        input_datetime: inputDatetime,
        source_timezone: selectedSource.timezone_id,
        target_timezone: selectedTarget.timezone_id,
        session_id: sessionId,
        dst_resolution: dstResolution,
      };
      const res = await create_conversion(payload);
      setResult(res);
      if (res.dst_type === 'overlap' && !dstResolution) {
        setError('This time is ambiguous due to DST. Please select earlier or later.');
      }
    } catch (e) {
      setError((e as Error).message);
    }
    setConverting(false);
  };
  const handleCopyResult = () => {
    if (result) {
      navigator.clipboard.writeText(result.converted_datetime);
      setToast('Copied to clipboard!');
      setTimeout(() => setToast(null), 2000);
    }
  };
  const handleReverseConvert = async () => {
    if (!result) return;
    const tmpSource = selectedSource;
    setSelectedSource(selectedTarget);
    setSelectedTarget(tmpSource);
    setSourceSearch(selectedTarget?.display_name || '');
    setTargetSearch(tmpSource?.display_name || '');
    setInputDatetime(result.converted_datetime);
    setConverting(true);
    setError(null);
    try {
      const payload: CreateConversionInput = {
        input_datetime: result.converted_datetime,
        source_timezone: result.target_timezone,
        target_timezone: result.source_timezone,
        session_id: sessionId,
        dst_resolution: null,
      };
      const res = await create_conversion(payload);
      setResult(res);
    } catch (e) {
      setError((e as Error).message);
    }
    setConverting(false);
  };
  const handleClear = () => {
    setSelectedSource(null);
    setSelectedTarget(null);
    setSourceSearch('');
    setTargetSearch('');
    setInputDatetime('');
    setDstResolution(null);
    setResult(null);
    setError(null);
  };
  const handleAddFavorite = async (tz: TimezoneResponse) => {
    try {
      await create_favorite({
        timezone_id: tz.timezone_id,
        session_id: sessionId,
        custom_label: null,
        display_order: favorites.length,
      });
      const data = await list_favorites(sessionId);
      setFavorites(data.items);
      setToast('Added to favorites!');
      setTimeout(() => setToast(null), 2000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const isFavorited = (tzId: string) => favorites.some(f => f.timezone_id === tzId);
  const handleFavoriteClick = (fav: FavoriteResponse, target: 'source' | 'target') => {
    const tz: TimezoneResponse = {
      timezone_id: fav.timezone_id,
      display_name: fav.display_name,
      region: fav.region,
      city: fav.city,
      abbreviation: fav.abbreviation,
      utc_offset: fav.utc_offset,
      utc_offset_minutes: 0,
    };
    if (target === 'source') {
      setSelectedSource(tz);
      setSourceSearch(tz.display_name);
    } else {
      setSelectedTarget(tz);
      setTargetSearch(tz.display_name);
    }
  };
  const getOffsetClass = (offset: string) => {
    if (offset.startsWith('+') && offset !== '+00:00') return 'offset-positive';
    if (offset.startsWith('-')) return 'offset-negative';
    return 'offset-neutral';
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Convert Timezone</h1>
        <p className="page-subtitle">Convert dates and times between any timezone</p>
      </div>
      {favorites.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: '0.75rem' }}>Quick Select Favorites</div>
          <div className="favorites-chips">
            {favorites.map(fav => (
              <button
                key={fav.id}
                className="favorite-chip"
                onClick={() => handleFavoriteClick(fav, 'source')}
                onContextMenu={(e) => { e.preventDefault(); handleFavoriteClick(fav, 'target'); }}
                title="Left-click: Set as source | Right-click: Set as target"
              >
                ⭐ {fav.custom_label || fav.city} ({fav.abbreviation})
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="card">
        <div className="form-group">
          <label className="form-label">Date & Time *</label>
          <input
            type="text"
            className="form-input"
            value={inputDatetime}
            onChange={(e) => setInputDatetime(e.target.value)}
            placeholder="YYYY-MM-DD HH:MM or MM/DD/YYYY HH:MM"
          />
          <p className="form-hint">Formats: YYYY-MM-DD HH:MM, MM/DD/YYYY HH:MM, DD/MM/YYYY HH:MM</p>
        </div>
        <div className="conversion-layout">
          <div>
            <div className="form-group">
              <label className="form-label">Source Region</label>
              <select
                className="form-select"
                value={sourceRegion}
                onChange={(e) => setSourceRegion(e.target.value)}
              >
                <option value="">All Regions</option>
                {REGION_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Source Timezone *</label>
              <div className="dropdown-container">
                <input
                  type="text"
                  className="dropdown-input"
                  value={sourceSearch}
                  onChange={(e) => { setSourceSearch(e.target.value); setSelectedSource(null); }}
                  onFocus={() => setSourceDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setSourceDropdownOpen(false), 200)}
                  placeholder="Search timezone..."
                />
                {sourceDropdownOpen && (
                  <div className="dropdown-list">
                    {sourceLoading ? (
                      <div style={{ padding: '0.75rem', textAlign: 'center' }}>
                        <div className="loading-spinner" style={{ margin: '0 auto' }}></div>
                      </div>
                    ) : sourceTimezones.length === 0 ? (
                      <div style={{ padding: '0.75rem', color: 'var(--color-text-muted)' }}>No timezones found</div>
                    ) : (
                      sourceTimezones.map(tz => (
                        <div
                          key={tz.timezone_id}
                          className={`dropdown-item ${selectedSource?.timezone_id === tz.timezone_id ? 'dropdown-item-selected' : ''}`}
                          onClick={() => { setSelectedSource(tz); setSourceSearch(tz.display_name); setSourceDropdownOpen(false); }}
                        >
                          <span>{tz.display_name}</span>
                          <button
                            className={`star-btn ${isFavorited(tz.timezone_id) ? 'favorited' : ''}`}
                            onClick={(e) => { e.stopPropagation(); handleAddFavorite(tz); }}
                          >
                            {isFavorited(tz.timezone_id) ? '★' : '☆'}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          <button className="swap-btn" onClick={handleSwap} title="Swap timezones">↔</button>
          <div>
            <div className="form-group">
              <label className="form-label">Target Region</label>
              <select
                className="form-select"
                value={targetRegion}
                onChange={(e) => setTargetRegion(e.target.value)}
              >
                <option value="">All Regions</option>
                {REGION_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Target Timezone *</label>
              <div className="dropdown-container">
                <input
                  type="text"
                  className="dropdown-input"
                  value={targetSearch}
                  onChange={(e) => { setTargetSearch(e.target.value); setSelectedTarget(null); }}
                  onFocus={() => setTargetDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setTargetDropdownOpen(false), 200)}
                  placeholder="Search timezone..."
                />
                {targetDropdownOpen && (
                  <div className="dropdown-list">
                    {targetLoading ? (
                      <div style={{ padding: '0.75rem', textAlign: 'center' }}>
                        <div className="loading-spinner" style={{ margin: '0 auto' }}></div>
                      </div>
                    ) : targetTimezones.length === 0 ? (
                      <div style={{ padding: '0.75rem', color: 'var(--color-text-muted)' }}>No timezones found</div>
                    ) : (
                      targetTimezones.map(tz => (
                        <div
                          key={tz.timezone_id}
                          className={`dropdown-item ${selectedTarget?.timezone_id === tz.timezone_id ? 'dropdown-item-selected' : ''}`}
                          onClick={() => { setSelectedTarget(tz); setTargetSearch(tz.display_name); setTargetDropdownOpen(false); }}
                        >
                          <span>{tz.display_name}</span>
                          <button
                            className={`star-btn ${isFavorited(tz.timezone_id) ? 'favorited' : ''}`}
                            onClick={(e) => { e.stopPropagation(); handleAddFavorite(tz); }}
                          >
                            {isFavorited(tz.timezone_id) ? '★' : '☆'}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        {result?.dst_type === 'overlap' && (
          <div className="form-group">
            <label className="form-label">DST Resolution</label>
            <select
              className="form-select"
              value={dstResolution || ''}
              onChange={(e) => setDstResolution(e.target.value as DstResolution || null)}
            >
              <option value="">Select...</option>
              {DST_RESOLUTION_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
            <p className="form-hint">This time is ambiguous due to DST fall-back. Choose which occurrence to use.</p>
          </div>
        )}
        {error && <div className="form-error">⚠️ {error}</div>}
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <button className="btn btn-primary" onClick={handleConvert} disabled={converting}>
            {converting ? <><div className="loading-spinner"></div> Converting...</> : '🔄 Convert'}
          </button>
          <button className="btn btn-secondary" onClick={handleClear}>Clear</button>
        </div>
      </div>
      {result && (
        <div className="result-card">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div>
              <div className="result-label">Source ({result.source_abbreviation})</div>
              <div className="result-value">{result.input_datetime}</div>
              <div style={{ fontSize: '0.875rem', opacity: 0.8 }}>{result.source_timezone}</div>
              <div style={{ fontSize: '0.875rem', opacity: 0.8 }}>UTC {result.source_utc_offset}</div>
            </div>
            <div>
              <div className="result-label">Target ({result.target_abbreviation})</div>
              <div className="result-value">{result.converted_datetime}</div>
              <div style={{ fontSize: '0.875rem', opacity: 0.8 }}>{result.target_timezone}</div>
              <div style={{ fontSize: '0.875rem', opacity: 0.8 }}>UTC {result.target_utc_offset}</div>
            </div>
          </div>
          <div className="result-diff">
            <span style={{ fontWeight: 600 }}>Time Difference: </span>
            <span className={getOffsetClass(result.time_difference_minutes >= 0 ? '+' : '-')}>
              {result.time_difference}
            </span>
          </div>
          {result.dst_warning && (
            <div style={{ marginTop: '0.75rem' }}>
              <span className={`badge ${result.dst_type === 'gap' ? 'badge-danger' : 'badge-warning'}`}>
                {result.dst_type === 'gap' ? '⚠️ Invalid Time (DST Gap)' : '⚠️ Ambiguous Time (DST)'}
              </span>
              <p style={{ fontSize: '0.875rem', marginTop: '0.25rem', opacity: 0.9 }}>{result.dst_warning}</p>
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleCopyResult}>📋 Copy Result</button>
            <button className="btn btn-secondary btn-sm" onClick={handleReverseConvert}>↩️ Reverse</button>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}