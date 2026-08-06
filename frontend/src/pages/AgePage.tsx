import { useState, useEffect } from 'react';
import { calculate_age, create_calculation_history, create_share_link, list_saved_dates } from '../api-client';
import type { AgeCalculationRequest, AgeCalculationResponse, SavedDateResponse } from '../types';
export default function AgePage() {
  const [form, setForm] = useState<AgeCalculationRequest>({ birth_date: '', include_time: false });
  const [result, setResult] = useState<AgeCalculationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [savedDates, setSavedDates] = useState<SavedDateResponse[]>([]);
  const [showSavedDates, setShowSavedDates] = useState(false);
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
    if (!form.birth_date) return;
    setLoading(true);
    try {
      const data: AgeCalculationRequest = {
        birth_date: new Date(form.birth_date).toISOString(),
        include_time: form.include_time
      };
      if (form.target_date) {
        data.target_date = new Date(form.target_date).toISOString();
      }
      const res = await calculate_age(data);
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
        calculation_type: 'age',
        input_parameters: form as unknown as Record<string, unknown>,
        result_summary: `${result.years} years, ${result.months} months, ${result.days} days`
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
        calculation_type: 'age',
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
  const selectSavedDate = (date: SavedDateResponse) => {
    setForm(f => ({ ...f, birth_date: date.date.slice(0, 16) }));
    setShowSavedDates(false);
  };
  const setCurrentTime = () => {
    setForm(f => ({ ...f, target_date: new Date().toISOString().slice(0, 16) }));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Age Calculator</h1>
        <p className="page-subtitle">Calculate precise age between two dates</p>
      </div>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Birth Date *</label>
              <div className="saved-date-picker">
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.birth_date}
                  onChange={e => setForm(f => ({ ...f, birth_date: e.target.value }))}
                  onFocus={() => setShowSavedDates(true)}
                  required
                />
                {showSavedDates && savedDates.length > 0 && (
                  <div className="saved-date-dropdown">
                    {savedDates.map(d => (
                      <div key={d.id} className="saved-date-option" onClick={() => selectSavedDate(d)}>
                        <span>{d.name}</span>
                        <span>{new Date(d.date).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Target Date (optional)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.target_date || ''}
                  onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))}
                />
                <button type="button" className="btn btn-secondary btn-sm" onClick={setCurrentTime}>Now</button>
              </div>
            </div>
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.include_time || false}
                onChange={e => setForm(f => ({ ...f, include_time: e.target.checked }))}
              />
              Include hours and minutes
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Calculating...' : 'Calculate Age'}
          </button>
        </form>
        {result && (
          <div className="result-panel">
            <div className="result-title">Your Age</div>
            <div className="result-main">
              {result.years} years, {result.months} months, {result.days} days
              {result.hours !== null && `, ${result.hours}h ${result.minutes}m`}
            </div>
            <div className="result-details">
              <div className="result-item">
                <div className="result-item-value">{result.total_days.toLocaleString()}</div>
                <div className="result-item-label">Total Days</div>
              </div>
              <div className="result-item">
                <div className="result-item-value">{result.total_weeks.toLocaleString()}</div>
                <div className="result-item-label">Total Weeks</div>
              </div>
              <div className="result-item">
                <div className="result-item-value">{result.total_months}</div>
                <div className="result-item-label">Total Months</div>
              </div>
              <div className="result-item">
                <div className="result-item-value">{result.days_until_next_birthday}</div>
                <div className="result-item-label">Days to Birthday</div>
              </div>
            </div>
            <div style={{ marginTop: 16, fontSize: 14, color: 'var(--text-muted)' }}>
              <p>Next birthday: {new Date(result.next_birthday).toLocaleDateString()}</p>
              {result.is_leap_year_birthday && <p>🎂 Born on a leap year!</p>}
            </div>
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