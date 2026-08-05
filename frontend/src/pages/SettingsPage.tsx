import { useState, useEffect } from 'react';
import { get_settings, update_settings } from '../api-client';
import type { Settings, UpdateSettings } from '../types';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState<UpdateSettings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (toast) {
      const timeout = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timeout);
    }
  }, [toast]);

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_settings();
      setSettings(data);
      setForm({
        decimal_places: data.decimal_places,
        max_display_length: data.max_display_length,
        result_timeout: data.result_timeout,
        thousands_separator: data.thousands_separator,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_settings(form);
      setSettings(updated);
      setToast('Settings saved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!window.confirm('Reset all settings to default values?')) return;
    
    setForm({
      decimal_places: 2,
      max_display_length: 16,
      result_timeout: 3000,
      thousands_separator: true,
    });
  };

  if (loading) {
    return <div className="loading">Loading settings...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Settings</h1>
        </div>
        <div className="card">
          <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator Settings</h1>
        <p className="page-subtitle">Configure calculator behavior and display options</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Decimal Places</label>
            <select
              className="form-select"
              value={form.decimal_places || 2}
              onChange={(e) => setForm(prev => ({ ...prev, decimal_places: Number(e.target.value) }))}
              required
            >
              {Array.from({ length: 11 }, (_, i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Max Display Length</label>
            <select
              className="form-select"
              value={form.max_display_length || 16}
              onChange={(e) => setForm(prev => ({ ...prev, max_display_length: Number(e.target.value) }))}
              required
            >
              {Array.from({ length: 25 }, (_, i) => i + 8).map(num => (
                <option key={num} value={num}>{num}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Result Timeout (ms)</label>
            <input
              type="number"
              className="form-input"
              min={1000}
              max={10000}
              value={form.result_timeout || 3000}
              onChange={(e) => setForm(prev => ({ ...prev, result_timeout: Number(e.target.value) }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.thousands_separator ?? true}
                onChange={(e) => setForm(prev => ({ ...prev, thousands_separator: e.target.checked }))}
              />
              Use thousands separator
            </label>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
            
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
            >
              Reset to Defaults
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}