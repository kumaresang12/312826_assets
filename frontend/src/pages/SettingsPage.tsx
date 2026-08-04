import { useState, useEffect } from 'react';
import { SettingsResponse, SettingsRequest, PRIORITY_OPTIONS, THEME_OPTIONS } from '../types';
import { get_settings, update_settings } from '../api-client';

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<SettingsRequest>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await get_settings();
      setSettings(response);
      setForm({
        default_priority: response.default_priority,
        auto_archive_completed: response.auto_archive_completed,
        archive_after_days: response.archive_after_days,
        notifications_enabled: response.notifications_enabled,
        theme: response.theme,
      });
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updatedSettings = await update_settings(form);
      setSettings(updatedSettings);
      setToast('Settings updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!window.confirm('Are you sure you want to reset all changes?')) return;
    if (settings) {
      setForm({
        default_priority: settings.default_priority,
        auto_archive_completed: settings.auto_archive_completed,
        archive_after_days: settings.archive_after_days,
        notifications_enabled: settings.notifications_enabled,
        theme: settings.theme,
      });
      setToast('Form reset to saved values');
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      <form className="settings-form" onSubmit={handleSubmit}>
        <div className="settings-section">
          <h3 className="settings-section-title">Task Defaults</h3>
          <div className="form-group">
            <label className="form-label">Default Priority</label>
            <select
              className="form-select"
              value={form.default_priority || 'medium'}
              onChange={(e) => setForm(prev => ({ ...prev, default_priority: e.target.value as any }))}
            >
              {PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="settings-section">
          <h3 className="settings-section-title">Auto-Archive</h3>
          <div className="form-group">
            <div className="checkbox-group">
              <input
                type="checkbox"
                className="form-checkbox"
                checked={form.auto_archive_completed || false}
                onChange={(e) => setForm(prev => ({ ...prev, auto_archive_completed: e.target.checked }))}
              />
              <label className="checkbox-label">Automatically archive completed tasks</label>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Archive after (days)</label>
            <input
              type="number"
              className="form-input"
              min="1"
              max="365"
              value={form.archive_after_days || 30}
              onChange={(e) => setForm(prev => ({ ...prev, archive_after_days: Number(e.target.value) }))}
            />
          </div>
        </div>

        <div className="settings-section">
          <h3 className="settings-section-title">Notifications</h3>
          <div className="form-group">
            <div className="checkbox-group">
              <input
                type="checkbox"
                className="form-checkbox"
                checked={form.notifications_enabled || false}
                onChange={(e) => setForm(prev => ({ ...prev, notifications_enabled: e.target.checked }))}
              />
              <label className="checkbox-label">Enable notifications</label>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h3 className="settings-section-title">Appearance</h3>
          <div className="form-group">
            <label className="form-label">Theme</label>
            <select
              className="form-select"
              value={form.theme || 'auto'}
              onChange={(e) => setForm(prev => ({ ...prev, theme: e.target.value as any }))}
            >
              {THEME_OPTIONS.map(theme => (
                <option key={theme} value={theme}>{theme}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Reset
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}