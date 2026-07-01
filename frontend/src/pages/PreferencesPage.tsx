import { useState, useEffect } from 'react';
import { get_preferences, update_preferences } from '../api-client';
import type { PreferencesResponse, PreferencesUpdateRequest } from '../types';
import { THEME_OPTIONS, LANGUAGE_OPTIONS, DATE_FORMAT_OPTIONS } from '../types';
export default function PreferencesPage() {
  const [preferences, setPreferences] = useState<PreferencesResponse | null>(null);
  const [form, setForm] = useState<PreferencesUpdateRequest>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_preferences();
        setPreferences(data);
        setForm({
          theme: data.theme,
          language: data.language,
          notification_email: data.notification_email,
          notification_sms: data.notification_sms,
          default_currency: data.default_currency,
          date_format: data.date_format,
        });
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await update_preferences(form);
      setPreferences(updated);
      showToast('Preferences saved successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  if (loading) {
    return (
      <div className="card">
        <div className="loading"><div className="spinner" />Loading preferences...</div>
      </div>
    );
  }
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Preferences</h3>
        </div>
        <div className="form-group">
          <label className="form-label">Theme</label>
          <select
            className="form-select"
            value={form.theme || ''}
            onChange={(e) => setForm((prev) => ({ ...prev, theme: e.target.value as PreferencesUpdateRequest['theme'] }))}
          >
            {THEME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Language</label>
          <select
            className="form-select"
            value={form.language || ''}
            onChange={(e) => setForm((prev) => ({ ...prev, language: e.target.value as PreferencesUpdateRequest['language'] }))}
          >
            {LANGUAGE_OPTIONS.map((l) => <option key={l} value={l}>{l === 'en' ? 'English' : l === 'hi' ? 'Hindi' : 'Marathi'}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date Format</label>
          <select
            className="form-select"
            value={form.date_format || ''}
            onChange={(e) => setForm((prev) => ({ ...prev, date_format: e.target.value as PreferencesUpdateRequest['date_format'] }))}
          >
            {DATE_FORMAT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Default Currency</label>
          <input
            type="text"
            className="form-input"
            maxLength={3}
            value={form.default_currency || ''}
            onChange={(e) => setForm((prev) => ({ ...prev, default_currency: e.target.value.toUpperCase() }))}
            placeholder="INR"
          />
        </div>
        <div className="form-group">
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={form.notification_email ?? false}
              onChange={(e) => setForm((prev) => ({ ...prev, notification_email: e.target.checked }))}
            />
            Email Notifications
          </label>
        </div>
        <div className="form-group">
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={form.notification_sms ?? false}
              onChange={(e) => setForm((prev) => ({ ...prev, notification_sms: e.target.checked }))}
            />
            SMS Notifications
          </label>
        </div>
        {preferences && (
          <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginTop: '1rem' }}>
            Last updated: {formatDate(preferences.updated_at)}
          </p>
        )}
        <div style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}