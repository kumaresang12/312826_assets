import { useState, useEffect } from 'react';
import { calculate_elapsed_time, create_calculation_history, create_share_link, list_saved_dates } from '../api-client';
import type { ElapsedTimeCalculationRequest, ElapsedTimeCalculationResponse, Precision, SavedDateResponse } from '../types';
import { PRECISION_OPTIONS } from '../types';
export default function ElapsedPage() {
  const [form, setForm] = useState<ElapsedTimeCalculationRequest>({
    start_date: '',
    end_date: '',
    precision: 'standard'
  });
  const [result, setResult] = useState<ElapsedTimeCalculationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [savedDates, setSavedDates] = useState<SavedDateResponse[]>([]);
  const [showStartDates, setShowStartDates] = useState(false);
  const [showEndDates, setShowEndDates] = useState(false);
  const [shareModal, setShareModal] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    list_saved_dates({ page_size: 50 }).then(r => setSavedDates(r.items)).catch(() => {});
  }, []);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.start_date || !form.end_date) return;
    setLoading(true);
    try {
      const data: ElapsedTimeCalculationRequest = {
        start_date: new Date(form.start_date).toISOString(),
        end_date: new Date(form.end_date).toISOString(),
        precision: form.precision
      };
      const res = await calculate_elapsed_time(data);
      setResult(res);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const handleSaveToHistory = async () => {
    if (!result) return;
    setSaving(true);
    try {
      await create_calculation_history({
        calculation_type: 'elapsed',
        input_parameters: form as unknown as Record<string, unknown>,
        result_summary: result.result.formatted || `${result.result.years}y ${result.result.months}m ${result.result.days}d`
      });
      showToast('Saved to history!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleShare = async () => {
    if (!result) return;
    try {
      const res = await create_share_link({
        calculation_type: 'elapsed',
        parameters: form as unknown as Record<string, unknown>
      });
      setShareModal(res.share_url);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };
  const copyToClipboard = () => {
    if (shareModal) {
      navigator.clipboard.writeText(shareModal);
      showToast('Copied!', 'success');
    }
  };
  const selectStartDate = (date: SavedDateResponse) => {
    setForm(f => ({ ...f, start_date: date.date.slice(0, 16) }));
    setShowStartDates(false);
  };
  const selectEndDate = (date: SavedDateResponse) => {
    setForm(f => ({ ...f, end_date: date.date.slice(0, 16) }));
    setShowEndDates(false);
  };
  const setNow = (field: 'start_date' | 'end_date') => {
    setForm(f => ({ ...f, [field]: new Date().toISOString().slice(0, 16) }));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Elapsed Time Calculator</h1>
        <p className="page-subtitle">Calculate exact time between two dates</p>
      </div>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <div className="saved-date-picker">
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.start_date}
                    onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                    onFocus={() => setShowStartDates(true)}
                    required
                  />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNow('start_date')}>Now</button>
                </div>
                {showStartDates && savedDates.length > 0 && (
                  <div className="saved-date-dropdown">
                    {savedDates.map(d => (
                      <div key={d.id} className="saved-date-option" onClick={() => selectStartDate(d)}>
                        <span>{d.name}</span>
                        <span>{new Date(d.date).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">End Date *</label>
              <div className="saved-date-picker">
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.end_date}
                    onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                    onFocus={() => setShowEndDates(true)}
                    required
                  />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNow('end_date')}>Now</button>
                </div>
                {showEndDates && savedDates.length > 0 && (
                  <div className="saved-date-dropdown">
                    {savedDates.map(d => (
                      <div key={d.id} className="saved-date-option" onClick={() => selectEndDate(d)}>
                        <span>{d.name}</span>
                        <span>{new Date(d.date).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Precision</label>
            <select
              className="form-select"
              value={form.precision}
              onChange={e => setForm(f => ({ ...f, precision: e.target.value as Precision }))}
            >
              {PRECISION_OPTIONS.map(opt => (
                <option key={opt} value={opt}>{opt.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Calculating...' : 'Calculate Elapsed Time'}
          </button>
        </form>
        {result && (
          <div className="result-panel">
            <div className="result-title">Elapsed Time</div>
            <div className="result-main">
              {result.result.formatted || `${result.result.years} years, ${result.result.months} months, ${result.result.days} days`}
            </div>
            <div className="result-details">
              <div className="result-item">
                <div className="result-item-value">{result.result.years}</div>
                <div className="result-item-label">Years</div>
              </div>
              <div className="result-item">
                <div className="result-item-value">{result.result.months}</div>
                <div className="result-item-label">Months</div>
              </div>
              <div className="result-item">
                <div className="result-item-value">{result.result.weeks}</div>
                <div className="result-item-label">Weeks</div>
              </div>
              <div className="result-item">
                <div className="result-item-value">{result.result.days}</div>
                <div className="result-item-label">Days</div>
              </div>
              {result.result.hours !== null && (
                <div className="result-item">
                  <div className="result-item-value">{result.result.hours}</div>
                  <div className="result-item-label">Hours</div>
                </div>
              )}
              {result.result.minutes !== null && (
                <div className="result-item">
                  <div className="result-item-value">{result.result.minutes}</div>
                  <div className="result-item-label">Minutes</div>
                </div>
              )}
            </div>
            {result.alternative_formats && (
              <div style={{ marginTop: 20 }}>
                <h4 style={{ fontSize: 14, marginBottom: 12, color: 'var(--text-muted)' }}>Alternative Formats</h4>
                <div className="result-details">
                  {result.alternative_formats.total_days !== undefined && (
                    <div className="result-item">
                      <div className="result-item-value">{result.alternative_formats.total_days.toLocaleString()}</div>
                      <div className="result-item-label">Total Days</div>
                    </div>
                  )}
                  {result.alternative_formats.total_hours !== undefined && (
                    <div className="result-item">
                      <div className="result-item-value">{result.alternative_formats.total_hours.toLocaleString()}</div>
                      <div className="result-item-label">Total Hours</div>
                    </div>
                  )}
                  {result.alternative_formats.total_minutes !== undefined && (
                    <div className="result-item">
                      <div className="result-item-value">{result.alternative_formats.total_minutes.toLocaleString()}</div>
                      <div className="result-item-label">Total Minutes</div>
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="btn-group">
              <button className="btn btn-secondary" onClick={handleSaveToHistory} disabled={saving}>
                {saving ? 'Saving...' : '💾 Save to History'}
              </button>
              <button className="btn btn-secondary" onClick={handleShare}>🔗 Share</button>
            </div>
          </div>
        )}
      </div>
      {shareModal && (
        <div className="modal-overlay" onClick={() => setShareModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Share Calculation</h3>
              <button className="modal-close" onClick={() => setShareModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Share Link</label>
              <input type="text" className="form-input" value={shareModal} readOnly />
            </div>
            <button className="btn btn-primary" onClick={copyToClipboard}>Copy Link</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}