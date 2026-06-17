import { useState, useEffect } from 'react';
import { get_settings, update_settings } from '../api-client';
import type { SettingsResponse, SettingsUpdateRequest } from '../types';
import { THEME_OPTIONS, DATE_FORMAT_OPTIONS } from '../types';
const LANGUAGE_OPTIONS = [{ value: 'en', label: 'English' }, { value: 'es', label: 'Spanish' }, { value: 'fr', label: 'French' }, { value: 'de', label: 'German' }];
const ITEMS_PER_PAGE_OPTIONS = [10, 20, 50, 100];
export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<SettingsUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await get_settings();
      setSettings(data);
      setForm({ theme: data.theme, language: data.language, notifications_enabled: data.notifications_enabled, email_notifications: data.email_notifications, desktop_notifications: data.desktop_notifications, items_per_page: data.items_per_page, date_format: data.date_format });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadSettings();
  }, []);
  const handleSave = async () => {
    setSubmitting(true);
    try {
      await update_settings(form);
      showToast('Settings updated successfully', 'success');
      loadSettings();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleReset = () => {
    setForm({ theme: 'system', language: 'en', notifications_enabled: true, email_notifications: true, desktop_notifications: false, items_per_page: 20, date_format: 'MM/DD/YYYY' });
  };
  if (loading) {
    return <div className="loading"><div className="spinner" />Loading settings...</div>;
  }
  if (error || !settings) {
    return <div className="empty-state"><p>Error: {error || 'Settings not found'}</p></div>;
  }
  return (
    <div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>
      <div className="card" style={{ padding: '1.5rem', maxWidth: '600px' }}>
        <div className="settings-section">
          <h3>Appearance</h3>
          <div className="form-group">
            <label className="form-label">Theme</label>
            <select className="form-select" value={form.theme || 'system'} onChange={(e) => setForm({ ...form, theme: e.target.value as SettingsUpdateRequest['theme'] })}>
              {THEME_OPTIONS.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Language</label>
            <select className="form-select" value={form.language || 'en'} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              {LANGUAGE_OPTIONS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date Format</label>
            <select className="form-select" value={form.date_format || 'MM/DD/YYYY'} onChange={(e) => setForm({ ...form, date_format: e.target.value as SettingsUpdateRequest['date_format'] })}>
              {DATE_FORMAT_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="settings-section">
          <h3>Notifications</h3>
          <div className="form-group">
            <label className="checkbox-group">
              <input type="checkbox" checked={form.notifications_enabled ?? true} onChange={(e) => setForm({ ...form, notifications_enabled: e.target.checked })} />
              Enable notifications
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox-group">
              <input type="checkbox" checked={form.email_notifications ?? true} onChange={(e) => setForm({ ...form, email_notifications: e.target.checked })} />
              Email notifications
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox-group">
              <input type="checkbox" checked={form.desktop_notifications ?? false} onChange={(e) => setForm({ ...form, desktop_notifications: e.target.checked })} />
              Desktop notifications
            </label>
          </div>
        </div>
        <div className="settings-section">
          <h3>Display</h3>
          <div className="form-group">
            <label className="form-label">Items per page</label>
            <select className="form-select" value={form.items_per_page || 20} onChange={(e) => setForm({ ...form, items_per_page: Number(e.target.value) })}>
              {ITEMS_PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={submitting}>{submitting ? 'Saving...' : 'Save Settings'}</button>
          <button className="btn btn-secondary" onClick={handleReset}>Reset to Defaults</button>
        </div>
      </div>
    </div>
  );
}