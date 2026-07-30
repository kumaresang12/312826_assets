import { useState, useEffect } from 'react';
import { get_settings, update_settings } from '../api-client';
import type { SettingsResponse, SettingsUpdate, Mode, AngleMode, Theme } from '../types';
import { MODE_OPTIONS, ANGLE_MODE_OPTIONS, THEME_OPTIONS } from '../types';

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [form, setForm] = useState<SettingsUpdate>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const s = await get_settings();
        setSettings(s);
        setForm({
          default_mode: s.default_mode,
          angle_mode: s.angle_mode,
          decimal_places: s.decimal_places,
          theme: s.theme,
          thousand_separator: s.thousand_separator
        });
        document.documentElement.setAttribute('data-theme', s.theme);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_settings(form);
      setSettings(updated);
      document.documentElement.setAttribute('data-theme', updated.theme);
      setToast('Settings saved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure calculator preferences</p>
      </div>
      <div className="card" style={{ maxWidth: 500 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Default Mode</label>
            <select
              className="form-select"
              value={form.default_mode || ''}
              onChange={e => setForm({ ...form, default_mode: e.target.value as Mode })}
              required
            >
              {MODE_OPTIONS.map(m => (
                <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Angle Mode</label>
            <select
              className="form-select"
              value={form.angle_mode || ''}
              onChange={e => setForm({ ...form, angle_mode: e.target.value as AngleMode })}
              required
            >
              {ANGLE_MODE_OPTIONS.map(a => (
                <option key={a} value={a}>{a.toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Decimal Places (0-10)</label>
            <input
              type="number"
              className="form-input"
              value={form.decimal_places ?? 2}
              onChange={e => setForm({ ...form, decimal_places: Number(e.target.value) })}
              min={0}
              max={10}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Theme</label>
            <select
              className="form-select"
              value={form.theme || ''}
              onChange={e => setForm({ ...form, theme: e.target.value as Theme })}
              required
            >
              {THEME_OPTIONS.map(t => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.thousand_separator ?? false}
                onChange={e => setForm({ ...form, thousand_separator: e.target.checked })}
              />
              <span>Use Thousand Separator</span>
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving} style={{ width: '100%' }}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
        {settings && (
          <div style={{ marginTop: 16, fontSize: 12, color: 'var(--color-text-muted)', textAlign: 'center' }}>
            Last updated: {new Date(settings.updated_at).toLocaleString()}
          </div>
        )}
      </div>
      {toast && <div className="toast success">{toast}</div>}
    </div>
  );
}