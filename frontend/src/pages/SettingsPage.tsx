import { useState, useEffect } from 'react';
import { get_settings, update_settings, get_currencies } from '../api-client';
import type { SettingsResponse, SettingsUpdateRequest, CurrencyResponse } from '../types';
const CACHE_EXPIRY_OPTIONS = [1, 4, 12, 24] as const;
const DECIMAL_OPTIONS = [2, 3, 4, 5, 6] as const;
export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [form, setForm] = useState<SettingsUpdateRequest>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [settingsData, currData] = await Promise.all([
        get_settings(),
        get_currencies({ is_active: true })
      ]);
      setSettings(settingsData);
      setCurrencies(currData.items);
      setForm({
        default_from_currency: settingsData.default_from_currency,
        default_to_currency: settingsData.default_to_currency,
        cache_expiry_hours: settingsData.cache_expiry_hours,
        auto_refresh_enabled: settingsData.auto_refresh_enabled,
        decimal_display_places: settingsData.decimal_display_places
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await update_settings(form);
      setSettings(updated);
      setToast('Settings saved!');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
        <span className="loading-spinner" />
      </div>
    );
  }
  if (error) {
    return <div className="warning-banner warning-critical">{error}</div>;
  }
  return (
    <div>
      <h1 className="page-title">Settings</h1>
      <div className="card">
        <div className="settings-item">
          <div>
            <div className="settings-label">Default From Currency</div>
            <div className="settings-desc">Currency to convert from by default</div>
          </div>
          <select
            className="form-select"
            style={{ width: '120px' }}
            value={form.default_from_currency || ''}
            onChange={(e) => setForm({ ...form, default_from_currency: e.target.value })}
          >
            {currencies.map((c) => (
              <option key={c.id} value={c.code}>{c.flag_emoji} {c.code}</option>
            ))}
          </select>
        </div>
        <div className="settings-item">
          <div>
            <div className="settings-label">Default To Currency</div>
            <div className="settings-desc">Currency to convert to by default</div>
          </div>
          <select
            className="form-select"
            style={{ width: '120px' }}
            value={form.default_to_currency || ''}
            onChange={(e) => setForm({ ...form, default_to_currency: e.target.value })}
          >
            {currencies.map((c) => (
              <option key={c.id} value={c.code}>{c.flag_emoji} {c.code}</option>
            ))}
          </select>
        </div>
        <div className="settings-item">
          <div>
            <div className="settings-label">Cache Expiry</div>
            <div className="settings-desc">How long to keep cached rates</div>
          </div>
          <select
            className="form-select"
            style={{ width: '100px' }}
            value={form.cache_expiry_hours || 4}
            onChange={(e) => setForm({ ...form, cache_expiry_hours: Number(e.target.value) as 1 | 4 | 12 | 24 })}
          >
            {CACHE_EXPIRY_OPTIONS.map((h) => (
              <option key={h} value={h}>{h}h</option>
            ))}
          </select>
        </div>
        <div className="settings-item">
          <div>
            <div className="settings-label">Auto Refresh</div>
            <div className="settings-desc">Automatically refresh rates</div>
          </div>
          <div
            className={`toggle ${form.auto_refresh_enabled ? 'active' : ''}`}
            onClick={() => setForm({ ...form, auto_refresh_enabled: !form.auto_refresh_enabled })}
          />
        </div>
        <div className="settings-item">
          <div>
            <div className="settings-label">Decimal Places</div>
            <div className="settings-desc">Precision for displayed amounts</div>
          </div>
          <select
            className="form-select"
            style={{ width: '80px' }}
            value={form.decimal_display_places || 2}
            onChange={(e) => setForm({ ...form, decimal_display_places: Number(e.target.value) })}
          >
            {DECIMAL_OPTIONS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>
      <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleSave} disabled={saving}>
        {saving ? <span className="loading-spinner" /> : 'Save Settings'}
      </button>
      {settings && (
        <div style={{ marginTop: '20px', fontSize: '12px', color: 'var(--color-text-muted)', textAlign: 'center' }}>
          Last updated: {new Date(settings.updated_at).toLocaleString()}
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}