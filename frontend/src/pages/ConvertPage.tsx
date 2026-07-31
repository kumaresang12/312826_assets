import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_timezones, convert_timezone, convert_timezone_batch, get_current_time } from '../api-client';
import type { TimezoneInfo, ConvertResponse, BatchConvertResponse, CurrentTimeResponse } from '../types';
export default function ConverterPage() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'single' | 'batch'>('single');
  const [timezones, setTimezones] = useState<TimezoneInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [datetime, setDatetime] = useState(() => {
    const now = new Date();
    return now.toISOString().slice(0, 16);
  });
  const [sourceTimezone, setSourceTimezone] = useState('UTC');
  const [targetTimezone, setTargetTimezone] = useState('America/New_York');
  const [result, setResult] = useState<ConvertResponse | null>(null);
  const [batchJson, setBatchJson] = useState('[]');
  const [batchResult, setBatchResult] = useState<BatchConvertResponse | null>(null);
  const [currentTime, setCurrentTime] = useState<CurrentTimeResponse | null>(null);
  const [tzSearch, setTzSearch] = useState('');
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_timezones();
        setTimezones(res.timezones);
        const preselect = searchParams.get('timezone');
        if (preselect) {
          setSourceTimezone(preselect);
        }
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [searchParams]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };
  const handleConvert = async () => {
    try {
      setConverting(true);
      const res = await convert_timezone({
        datetime: new Date(datetime).toISOString(),
        source_timezone: sourceTimezone,
        target_timezone: targetTimezone,
      });
      setResult(res);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setConverting(false);
    }
  };
  const handleBatchConvert = async () => {
    try {
      const conversions = JSON.parse(batchJson);
      if (!Array.isArray(conversions) || conversions.length === 0) {
        showToast('Invalid JSON: must be a non-empty array of conversions', 'error');
        return;
      }
      setConverting(true);
      const res = await convert_timezone_batch({ conversions });
      setBatchResult(res);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setConverting(false);
    }
  };
  const handleGetCurrentTime = async () => {
    try {
      setConverting(true);
      const res = await get_current_time(sourceTimezone);
      setCurrentTime(res);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setConverting(false);
    }
  };
  const handleSwap = () => {
    const tmp = sourceTimezone;
    setSourceTimezone(targetTimezone);
    setTargetTimezone(tmp);
    setResult(null);
  };
  const handleClear = () => {
    setDatetime(new Date().toISOString().slice(0, 16));
    setSourceTimezone('UTC');
    setTargetTimezone('America/New_York');
    setResult(null);
    setBatchJson('[]');
    setBatchResult(null);
    setCurrentTime(null);
  };
  const filteredTz = timezones.filter((tz) =>
    tz.name.toLowerCase().includes(tzSearch.toLowerCase())
  );
  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Time Zone Converter</h1>
      </div>
      <div className="tabs">
        <button className={`tab ${tab === 'single' ? 'active' : ''}`} onClick={() => setTab('single')}>
          Single Conversion
        </button>
        <button className={`tab ${tab === 'batch' ? 'active' : ''}`} onClick={() => setTab('batch')}>
          Batch Conversion
        </button>
      </div>
      <div className="card">
        {tab === 'single' ? (
          <>
            <div className="converter-form">
              <div className="form-group">
                <label className="form-label">Date & Time <span className="required">*</span></label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={datetime}
                  onChange={(e) => setDatetime(e.target.value)}
                />
              </div>
              <div className="tz-select-row">
                <div className="form-group">
                  <label className="form-label">Source Time Zone <span className="required">*</span></label>
                  <select
                    className="form-input"
                    value={sourceTimezone}
                    onChange={(e) => setSourceTimezone(e.target.value)}
                  >
                    {filteredTz.map((tz) => (
                      <option key={tz.name} value={tz.name}>
                        {tz.name} ({tz.utc_offset})
                      </option>
                    ))}
                  </select>
                </div>
                <button className="swap-btn" onClick={handleSwap} title="Swap">⇄</button>
                <div className="form-group">
                  <label className="form-label">Target Time Zone <span className="required">*</span></label>
                  <select
                    className="form-input"
                    value={targetTimezone}
                    onChange={(e) => setTargetTimezone(e.target.value)}
                  >
                    {filteredTz.map((tz) => (
                      <option key={tz.name} value={tz.name}>
                        {tz.name} ({tz.utc_offset})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Filter Time Zones</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search time zones..."
                  value={tzSearch}
                  onChange={(e) => setTzSearch(e.target.value)}
                />
              </div>
              <div className="actions-row">
                <button className="btn btn-primary" onClick={handleConvert} disabled={converting}>
                  {converting ? 'Converting...' : '🔄 Convert'}
                </button>
                <button className="btn btn-secondary" onClick={handleGetCurrentTime} disabled={converting}>
                  🕐 Get Current Time
                </button>
                <button className="btn btn-secondary" onClick={handleClear}>Clear</button>
              </div>
            </div>
            {result && (
              <div className="converter-result">
                <div className="result-time">
                  <div className="result-datetime">
                    {new Date(result.source_datetime).toLocaleString()}
                  </div>
                  <div className="result-tz">{result.source_timezone} ({result.utc_offset_source})</div>
                  <div className="result-meta">
                    <span>DST: {result.is_dst_source ? 'Yes' : 'No'}</span>
                  </div>
                </div>
                <div className="result-arrow">↓</div>
                <div className="result-time">
                  <div className="result-datetime">
                    {new Date(result.target_datetime).toLocaleString()}
                  </div>
                  <div className="result-tz">{result.target_timezone} ({result.utc_offset_target})</div>
                  <div className="result-meta">
                    <span>DST: {result.is_dst_target ? 'Yes' : 'No'}</span>
                  </div>
                </div>
              </div>
            )}
            {currentTime && (
              <div className="converter-result">
                <div className="result-time">
                  <div className="result-datetime">
                    {new Date(currentTime.datetime).toLocaleString()}
                  </div>
                  <div className="result-tz">{currentTime.timezone} ({currentTime.utc_offset})</div>
                  <div className="result-meta">
                    <span>DST: {currentTime.is_dst ? 'Yes' : 'No'}</span>
                    {currentTime.day_of_week && <span>{currentTime.day_of_week}</span>}
                    {currentTime.week_number && <span>Week {currentTime.week_number}</span>}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="form-group">
              <label className="form-label">Conversions JSON (max 100) <span className="required">*</span></label>
              <textarea
                className="form-input"
                style={{ minHeight: '200px', fontFamily: 'monospace' }}
                value={batchJson}
                onChange={(e) => setBatchJson(e.target.value)}
                placeholder='[{"datetime": "2024-01-01T12:00:00Z", "source_timezone": "UTC", "target_timezone": "America/New_York"}]'
              />
              <div className="form-hint">
                Array of objects with datetime, source_timezone, target_timezone
              </div>
            </div>
            <div className="actions-row">
              <button className="btn btn-primary" onClick={handleBatchConvert} disabled={converting}>
                {converting ? 'Converting...' : '🔄 Convert Batch'}
              </button>
              <button className="btn btn-secondary" onClick={() => { setBatchJson('[]'); setBatchResult(null); }}>
                Clear
              </button>
            </div>
            {batchResult && (
              <div className="converter-result">
                <div style={{ marginBottom: '1rem' }}>
                  <strong>Results:</strong> {batchResult.successful} successful, {batchResult.failed} failed
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Status</th>
                      <th>Source</th>
                      <th>Target</th>
                      <th>Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchResult.results.map((r) => (
                      <tr key={r.index}>
                        <td>{r.index + 1}</td>
                        <td>
                          <span className={`pill ${r.success ? 'pill-green' : 'pill-red'}`}>
                            {r.success ? 'Success' : 'Failed'}
                          </span>
                        </td>
                        <td>{r.result ? new Date(r.result.source_datetime).toLocaleString() : '-'}</td>
                        <td>{r.result ? new Date(r.result.target_datetime).toLocaleString() : '-'}</td>
                        <td>{r.error || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}