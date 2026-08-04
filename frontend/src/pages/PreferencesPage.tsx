import { useState, useEffect } from 'react';
import { get_preferences, update_preferences } from '../api-client';
import type { PreferencesRequest, PreferencesResponse } from '../types';

export default function PreferencesPage() {
  const [preferences, setPreferences] = useState<PreferencesResponse | null>(null);
  const [form, setForm] = useState<PreferencesRequest>({
    decimal_places: 2,
    display_mode: 'standard',
    save_history: true,
    sound_enabled: false,
    theme: 'dark',
    auto_clear_errors: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadPreferences = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_preferences();
      setPreferences(data);
      setForm({
        decimal_places: data.decimal_places,
        display_mode: data.display_mode,
        save_history: data.save_history,
        sound_enabled: data.sound_enabled,
        theme: data.theme,
        auto_clear_errors: data.auto_clear_errors
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreferences();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', form.theme || 'dark');
  }, [form.theme]);

  const handleSave = async () => {
    try {
      setSaving(true);
      await update_preferences(form);
      setToast('Preferences saved successfully');
      loadPreferences();
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all preferences to defaults?')) {
      setForm({
        decimal_places: 2,
        display_mode: 'standard',
        save_history: true,
        sound_enabled: false,
        theme: 'dark',
        auto_clear_errors: true
      });
    }
  };

  if (loading) {
    return <div className="loading">Loading preferences...</div>;
  }

  if (error) {
    return <div className="error-text">Error loading preferences: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure your calculator preferences</p>
      </div>

      <div className="card">
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Decimal Places</label>
            <input
              type="number"
              className="form-input"
              min="0"
              max="10"
              value={form.decimal_places}
              onChange={(e) => setForm({ ...form, decimal_places: Number(e.target.value) })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Display Mode</label>
            <div className="form-radio-group">
              <label className="form-radio">
                <input
                  type="radio"
                  name="display_mode"
                  value="standard"
                  checked={form.display_mode === 'standard'}
                  onChange={(e) => setForm({ ...form, display_mode: e.target.value as 'standard' | 'scientific' })}
                />
                Standard
              </label>
              <label className="form-radio">
                <input
                  type="radio"
                  name="display_mode"
                  value="scientific"
                  checked={form.display_mode === 'scientific'}
                  onChange={(e) => setForm({ ...form, display_mode: e.target.value as 'standard' | 'scientific' })}
                />
                Scientific
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Theme</label>
            <div className="form-radio-group">
              <label className="form-radio">
                <input
                  type="radio"
                  name="theme"
                  value="dark"
                  checked={form.theme === 'dark'}
                  onChange={(e) => setForm({ ...form, theme: e.target.value as 'dark' | 'light' })}
                />
                Dark
              </label>
              <label className="form-radio">
                <input
                  type="radio"
                  name="theme"
                  value="light"
                  checked={form.theme === 'light'}
                  onChange={(e) => setForm({ ...form, theme: e.target.value as 'dark' | 'light' })}
                />
                Light
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.save_history || false}
                onChange={(e) => setForm({ ...form, save_history: e.target.checked })}
              />
              Save calculation history
            </label>
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.sound_enabled || false}
                onChange={(e) => setForm({ ...form, sound_enabled: e.target.checked })}
              />
              Enable sound effects
            </label>
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.auto_clear_errors || false}
                onChange={(e) => setForm({ ...form, auto_clear_errors: e.target.checked })}
              />
              Auto-clear errors
            </label>
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                className="button" 
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
              <button 
                className="button secondary" 
                onClick={handleReset}
                disabled={saving}
              >
                Reset to Defaults
              </button>
            </div>
          </div>
        </div>
      </div>

      {preferences && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Current Preferences</h3>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            <p>Last updated: {new Date(preferences.updated_at).toLocaleString()}</p>
            <p>Preferences ID: {preferences.id}</p>
          </div>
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