import { useState, useEffect } from 'react';
import { get_preferences, update_preferences } from '../api-client';
import type { PreferencesResponse, PreferencesRequest, Theme } from '../types';
import { THEME_OPTIONS } from '../types';

export default function PreferencesPage() {
  const [preferences, setPreferences] = useState<PreferencesResponse | null>(null);
  const [form, setForm] = useState<PreferencesRequest>({
    theme: 'light',
    decimal_places: 2,
    sound_enabled: true,
    keyboard_shortcuts: true,
    history_limit: 100,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadPreferences();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPreferences = async () => {
    setLoading(true);
    try {
      const prefs = await get_preferences();
      setPreferences(prefs);
      setForm({
        theme: prefs.theme,
        decimal_places: prefs.decimal_places,
        sound_enabled: prefs.sound_enabled,
        keyboard_shortcuts: prefs.keyboard_shortcuts,
        history_limit: prefs.history_limit,
      });
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await update_preferences(form);
      setPreferences(updated);
      setToast('Preferences saved successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof PreferencesRequest, value: string | boolean | number) => {
    setForm(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const formatPreviewNumber = (value: number): string => {
    return value.toFixed(form.decimal_places || 0).replace(/\.?0+$/, '');
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Settings</h1>
          <p className="page-description">Configure your calculator preferences</p>
        </div>
        <div className="card">
          <div style={{ padding: '2rem', textAlign: 'center' }}>Loading preferences...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-description">Configure your calculator preferences</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Calculator Preferences</h2>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
          <div className="form-group">
            <label className="form-label">Theme</label>
            <select
              className="form-select"
              value={form.theme}
              onChange={(e) => handleInputChange('theme', e.target.value as Theme)}
            >
              {THEME_OPTIONS.map((theme) => (
                <option key={theme} value={theme}>
                  {theme.charAt(0).toUpperCase() + theme.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Decimal Places ({form.decimal_places})
              <span style={{ marginLeft: '1rem', color: 'var(--gray-500)' }}>
                Preview: {formatPreviewNumber(123.456789)}
              </span>
            </label>
            <input
              type="range"
              min="0"
              max="10"
              value={form.decimal_places}
              onChange={(e) => handleInputChange('decimal_places', Number(e.target.value))}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.sound_enabled}
                onChange={(e) => handleInputChange('sound_enabled', e.target.checked)}
              />
              Enable button sounds
            </label>
          </div>

          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.keyboard_shortcuts}
                onChange={(e) => handleInputChange('keyboard_shortcuts', e.target.checked)}
              />
              Enable keyboard shortcuts
            </label>
          </div>

          <div className="form-group">
            <label className="form-label">History Limit</label>
            <input
              type="number"
              min="10"
              max="1000"
              value={form.history_limit}
              onChange={(e) => handleInputChange('history_limit', Number(e.target.value))}
              className="form-input"
            />
            <small style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
              Maximum number of calculations to store (10-1000)
            </small>
          </div>

          <button
            type="submit"
            className="btn btn-success"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      </div>

      {preferences && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Current Settings</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <strong>Theme:</strong> {preferences.theme}
            </div>
            <div>
              <strong>Decimal Places:</strong> {preferences.decimal_places}
            </div>
            <div>
              <strong>Sound:</strong> {preferences.sound_enabled ? 'Enabled' : 'Disabled'}
            </div>
            <div>
              <strong>Shortcuts:</strong> {preferences.keyboard_shortcuts ? 'Enabled' : 'Disabled'}
            </div>
            <div>
              <strong>History Limit:</strong> {preferences.history_limit}
            </div>
          </div>
          <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--gray-500)' }}>
            Last updated: {new Date(preferences.updated_at).toLocaleString()}
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Failed') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}