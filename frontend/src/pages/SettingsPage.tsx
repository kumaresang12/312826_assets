import { useState, useEffect } from 'react';
import { get_settings, update_settings } from '../api-client';
import type { SettingsResponse, SettingsUpdateRequest } from '../types';

function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<SettingsUpdateRequest>({});
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await get_settings();
      setSettings(data);
      setForm({
        otp_expiry_minutes: data.otp_expiry_minutes,
        otp_max_attempts: data.otp_max_attempts,
        otp_resend_cooldown_seconds: data.otp_resend_cooldown_seconds,
        otp_max_resends: data.otp_max_resends,
        welcome_email_enabled: data.welcome_email_enabled,
        welcome_sms_enabled: data.welcome_sms_enabled,
        crm_integration_enabled: data.crm_integration_enabled
      });
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (key: keyof SettingsUpdateRequest, value: any) => {
    setForm({ ...form, [key]: value });
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const updated = await update_settings(form);
      setSettings(updated);
      setHasChanges(false);
      setToast('Settings updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!settings) return;
    
    if (window.confirm('Are you sure you want to reset all settings to their current saved values?')) {
      setForm({
        otp_expiry_minutes: settings.otp_expiry_minutes,
        otp_max_attempts: settings.otp_max_attempts,
        otp_resend_cooldown_seconds: settings.otp_resend_cooldown_seconds,
        otp_max_resends: settings.otp_max_resends,
        welcome_email_enabled: settings.welcome_email_enabled,
        welcome_sms_enabled: settings.welcome_sms_enabled,
        crm_integration_enabled: settings.crm_integration_enabled
      });
      setHasChanges(false);
      setToast('Form reset to saved values');
    }
  };

  if (loading) {
    return <div className="loading">Loading settings...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        <button onClick={loadSettings} className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Retry
        </button>
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure OTP and notification preferences</p>
      </div>

      <div className="card">
        <h2>OTP Configuration</h2>
        
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">OTP Expiry (minutes)</label>
            <input
              type="number"
              min="1"
              max="60"
              className="form-input"
              value={form.otp_expiry_minutes || ''}
              onChange={(e) => handleFormChange('otp_expiry_minutes', Number(e.target.value))}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Max OTP Attempts</label>
            <input
              type="number"
              min="1"
              max="10"
              className="form-input"
              value={form.otp_max_attempts || ''}
              onChange={(e) => handleFormChange('otp_max_attempts', Number(e.target.value))}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Resend Cooldown (seconds)</label>
            <input
              type="number"
              min="10"
              max="300"
              className="form-input"
              value={form.otp_resend_cooldown_seconds || ''}
              onChange={(e) => handleFormChange('otp_resend_cooldown_seconds', Number(e.target.value))}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Max Resends</label>
            <input
              type="number"
              min="1"
              max="10"
              className="form-input"
              value={form.otp_max_resends || ''}
              onChange={(e) => handleFormChange('otp_max_resends', Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Notification Settings</h2>
        
        <div className="form-group">
          <div className="form-checkbox">
            <input
              type="checkbox"
              id="welcome_email"
              checked={form.welcome_email_enabled || false}
              onChange={(e) => handleFormChange('welcome_email_enabled', e.target.checked)}
            />
            <label htmlFor="welcome_email" className="form-label">Send welcome email</label>
          </div>
        </div>
        
        <div className="form-group">
          <div className="form-checkbox">
            <input
              type="checkbox"
              id="welcome_sms"
              checked={form.welcome_sms_enabled || false}
              onChange={(e) => handleFormChange('welcome_sms_enabled', e.target.checked)}
            />
            <label htmlFor="welcome_sms" className="form-label">Send welcome SMS</label>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Integration Settings</h2>
        
        <div className="form-group">
          <div className="form-checkbox">
            <input
              type="checkbox"
              id="crm_integration"
              checked={form.crm_integration_enabled || false}
              onChange={(e) => handleFormChange('crm_integration_enabled', e.target.checked)}
            />
            <label htmlFor="crm_integration" className="form-label">Enable CRM integration</label>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        <button
          onClick={handleSave}
          className="btn btn-primary"
          disabled={!hasChanges || saving}
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
        
        <button
          onClick={handleReset}
          className="btn"
          disabled={!hasChanges || saving}
        >
          Reset to Defaults
        </button>
      </div>

      {settings && (
        <div className="card" style={{ marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-light)' }}>
          <div><strong>Last Updated:</strong> {new Date(settings.updated_at).toLocaleString()}</div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default SettingsPage;