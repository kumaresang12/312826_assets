import { useState, useEffect } from 'react';
import { get_settings, update_settings } from '../api-client';
import type { SettingsResponse, SettingsUpdateRequest, IdGenerationMethod } from '../types';
import { ID_GENERATION_METHOD_OPTIONS } from '../types';

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<SettingsUpdateRequest>({});

  useEffect(() => {
    const load = async () => {
      try {
        const s = await get_settings();
        setSettings(s);
        setForm({
          id_generation_method: s.id_generation_method,
          id_prefix: s.id_prefix,
          otp_expiry_minutes: s.otp_expiry_minutes,
          otp_max_attempts: s.otp_max_attempts,
          otp_resend_cooldown_seconds: s.otp_resend_cooldown_seconds,
          max_resends: s.max_resends,
          account_lock_duration_minutes: s.account_lock_duration_minutes
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await update_settings(form);
      setSettings(updated);
      showToast('Settings saved successfully');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure system settings for onboarding</p>
      </div>
      <div className="card">
        {error && <p className="form-error" style={{ marginBottom: '1rem' }}>{error}</p>}
        <div className="settings-section">
          <h3 className="settings-section-title">Customer ID Generation</h3>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Generation Method</label>
              <select
                className="form-select"
                value={form.id_generation_method || ''}
                onChange={e => setForm(prev => ({ ...prev, id_generation_method: e.target.value as IdGenerationMethod }))}
              >
                {ID_GENERATION_METHOD_OPTIONS.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">ID Prefix</label>
              <input
                type="text"
                className="form-input"
                value={form.id_prefix || ''}
                onChange={e => setForm(prev => ({ ...prev, id_prefix: e.target.value }))}
                placeholder="e.g., CUST"
              />
            </div>
          </div>
        </div>
        <div className="settings-section">
          <h3 className="settings-section-title">OTP Configuration</h3>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">OTP Expiry (minutes)</label>
              <input
                type="number"
                className="form-input"
                value={form.otp_expiry_minutes || ''}
                onChange={e => setForm(prev => ({ ...prev, otp_expiry_minutes: Number(e.target.value) }))}
                min={1}
                max={60}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Attempts</label>
              <input
                type="number"
                className="form-input"
                value={form.otp_max_attempts || ''}
                onChange={e => setForm(prev => ({ ...prev, otp_max_attempts: Number(e.target.value) }))}
                min={1}
                max={10}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Resend Cooldown (seconds)</label>
              <input
                type="number"
                className="form-input"
                value={form.otp_resend_cooldown_seconds || ''}
                onChange={e => setForm(prev => ({ ...prev, otp_resend_cooldown_seconds: Number(e.target.value) }))}
                min={30}
                max={300}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Resends</label>
              <input
                type="number"
                className="form-input"
                value={form.max_resends || ''}
                onChange={e => setForm(prev => ({ ...prev, max_resends: Number(e.target.value) }))}
                min={1}
                max={5}
              />
            </div>
          </div>
        </div>
        <div className="settings-section">
          <h3 className="settings-section-title">Security</h3>
          <div className="form-group" style={{ maxWidth: '300px' }}>
            <label className="form-label">Account Lock Duration (minutes)</label>
            <input
              type="number"
              className="form-input"
              value={form.account_lock_duration_minutes || ''}
              onChange={e => setForm(prev => ({ ...prev, account_lock_duration_minutes: Number(e.target.value) }))}
              min={1}
              max={1440}
            />
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--gray-200)' }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
        {settings?.updated_at && (
          <p style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--gray-500)' }}>
            Last updated: {new Date(settings.updated_at).toLocaleString()}
          </p>
        )}
      </div>
      {toast && <div className="toast success">{toast}</div>}
    </div>
  );
}