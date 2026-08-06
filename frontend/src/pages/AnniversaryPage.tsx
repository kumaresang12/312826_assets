import { useState, useEffect } from 'react';
import { calculate_anniversary, create_calculation_history, create_share_link, list_saved_dates } from '../api-client';
import type { AnniversaryCalculationRequest, AnniversaryCalculationResponse, AnniversaryType, SavedDateResponse } from '../types';
import { ANNIVERSARY_TYPE_OPTIONS } from '../types';
export default function AnniversaryPage() {
  const [form, setForm] = useState<AnniversaryCalculationRequest>({
    start_date: '',
    anniversary_type: 'yearly',
    milestone_count: 10,
    reverse_mode: false
  });
  const [result, setResult] = useState<AnniversaryCalculationResponse | null>(null);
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
    if (!form.start_date) return;
    setLoading(true);
    try {
      const data: AnniversaryCalculationRequest = {
        start_date: new Date(form.start_date).toISOString(),
        anniversary_type: form.anniversary_type,
        milestone_count: form.milestone_count,
        reverse_mode: form.reverse_mode
      };
      if (form.anniversary_type === 'custom' && form.custom_interval_days) {
        data.custom_interval_days = form.custom_interval_days;
      }
      if (form.reverse_mode && form.anniversary_number) {
        data.anniversary_number = form.anniversary_number;
      }
      if (form.reference_date) {
        data.reference_date = new Date(form.reference_date).toISOString();
      }
      const res = await calculate_anniversary(data);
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
      const summary = result.next_anniversary 
        ? `Next: ${result.next_anniversary.label} on ${new Date(result.next_anniversary.date).toLocaleDateString()}`
        : `${result.milestones.length} milestones calculated`;
      await create_calculation_history({
        calculation_type: 'anniversary',
        input_parameters: form as unknown as Record<string, unknown>,
        result_summary: summary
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
        calculation_type: 'anniversary',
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
    setForm(f => ({ ...f, start_date: date.date.slice(0, 16) }));
    setShowSavedDates(false);
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Anniversary Calculator</h1>
        <p className="page-subtitle">Calculate anniversary dates and milestones</p>
      </div>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <div className="saved-date-picker">
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.start_date}
                  onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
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
              <label className="form-label">Anniversary Type *</label>
              <select
                className="form-select"
                value={form.anniversary_type}
                onChange={e => setForm(f => ({ ...f, anniversary_type: e.target.value as AnniversaryType }))}
              >
                {ANNIVERSARY_TYPE_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
          {form.anniversary_type === 'custom' && (
            <div className="form-group">
              <label className="form-label">Custom Interval (days)</label>
              <input
                type="number"
                className="form-input"
                min="1"
                value={form.custom_interval_days || ''}
                onChange={e => setForm(f => ({ ...f, custom_interval_days: Number(e.target.value) }))}
              />
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Milestones to Show</label>
              <input
                type="number"
                className="form-input"
                min="1"
                max="50"
                value={form.milestone_count || 10}
                onChange={e => setForm(f => ({ ...f, milestone_count: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Reference Date</label>
              <input
                type="datetime-local"
                className="form-input"
                value={form.reference_date || ''}
                onChange={e => setForm(f => ({ ...f, reference_date: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.reverse_mode || false}
                onChange={e => setForm(f => ({ ...f, reverse_mode: e.target.checked }))}
              />
              Reverse mode (find original date)
            </label>
          </div>
          {form.reverse_mode && (
            <div className="form-group">
              <label className="form-label">Anniversary Number</label>
              <input
                type="number"
                className="form-input"
                min="1"
                value={form.anniversary_number || ''}
                onChange={e => setForm(f => ({ ...f, anniversary_number: Number(e.target.value) }))}
              />
            </div>
          )}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Calculating...' : 'Calculate Anniversary'}
          </button>
        </form>
        {result && (
          <div className="result-panel">
            <div className="result-title">Anniversary Milestones</div>
            {result.next_anniversary && (
              <div className="result-main">
                {result.next_anniversary.label}
                <div style={{ fontSize: 16, fontWeight: 400, marginTop: 8 }}>
                  {new Date(result.next_anniversary.date).toLocaleDateString()}
                  {result.next_anniversary.days_away !== undefined && (
                    <span style={{ marginLeft: 12, color: 'var(--text-muted)' }}>
                      ({result.next_anniversary.days_away} days away)
                    </span>
                  )}
                </div>
              </div>
            )}
            {result.original_date_calculated && (
              <div style={{ marginBottom: 16 }}>
                <strong>Original Date:</strong> {new Date(result.original_date_calculated).toLocaleDateString()}
              </div>
            )}
            <div className="milestones-list">
              {result.milestones.map(m => (
                <div key={m.number} className={`milestone-item ${m.is_past ? 'past' : ''}`}>
                  <span className="milestone-label">{m.label || `#${m.number}`}</span>
                  <span className="milestone-date">{new Date(m.date).toLocaleDateString()}</span>
                  {m.days_away !== undefined && (
                    <span className="milestone-days">
                      {m.days_away > 0 ? `+${m.days_away}d` : `${m.days_away}d`}
                    </span>
                  )}
                </div>
              ))}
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