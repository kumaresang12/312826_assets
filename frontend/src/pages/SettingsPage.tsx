import React, { useState, useEffect } from 'react'
import { get_settings, update_settings } from '../api-client'
import type { Settings, SettingsUpdate, Theme, AngleMode } from '../types'
import { THEME_OPTIONS, ANGLE_MODE_OPTIONS } from '../types'

function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (settings?.theme) {
      applyTheme(settings.theme);
    }
  }, [settings?.theme]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await get_settings();
      setSettings(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (update: SettingsUpdate) => {
    if (!settings) return;
    
    try {
      const updated = await update_settings(update);
      setSettings(updated);
      setToast('Settings updated');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const applyTheme = (theme: Theme) => {
    const root = document.documentElement;
    if (theme === 'system') {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', theme);
    }
  };

  const resetToDefaults = async () => {
    if (!window.confirm('Reset all settings to default values?')) return;

    const defaults: SettingsUpdate = {
      theme: 'system',
      angle_mode: 'degrees',
      decimal_places: 10,
      scientific_notation: false,
      haptic_feedback: true,
      sound_enabled: false,
      history_limit: 100
    };

    await updateSetting(defaults);
  };

  if (loading && !settings) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="empty-state">
        <p>Failed to load settings</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-description">Customize your calculator preferences</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Calculator Settings</h2>
        </div>
        <div className="card-content">
          <div className="settings-grid">
            <div className="setting-item">
              <div className="setting-info">
                <h4>Theme</h4>
                <p>Choose your preferred color scheme</p>
              </div>
              <select
                className="form-select"
                value={settings.theme}
                onChange={e => updateSetting({ theme: e.target.value as Theme })}
              >
                {THEME_OPTIONS.map(theme => (
                  <option key={theme} value={theme}>{theme}</option>
                ))}
              </select>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <h4>Angle Mode</h4>
                <p>Default unit for trigonometric functions</p>
              </div>
              <select
                className="form-select"
                value={settings.angle_mode}
                onChange={e => updateSetting({ angle_mode: e.target.value as AngleMode })}
              >
                {ANGLE_MODE_OPTIONS.map(mode => (
                  <option key={mode} value={mode}>{mode}</option>
                ))}
              </select>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <h4>Decimal Places</h4>
                <p>Number of decimal places in results (0-15)</p>
              </div>
              <input
                type="number"
                className="form-input"
                min={0}
                max={15}
                value={settings.decimal_places}
                onChange={e => updateSetting({ decimal_places: Number(e.target.value) })}
                style={{ width: '80px' }}
              />
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <h4>Scientific Notation</h4>
                <p>Display large numbers in scientific notation</p>
              </div>
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={settings.scientific_notation || false}
                  onChange={e => updateSetting({ scientific_notation: e.target.checked })}
                />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <h4>Haptic Feedback</h4>
                <p>Vibration feedback for button presses (mobile)</p>
              </div>
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={settings.haptic_feedback}
                  onChange={e => updateSetting({ haptic_feedback: e.target.checked })}
                />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <h4>Sound Effects</h4>
                <p>Audio feedback for button presses</p>
              </div>
              <label className="checkbox-group">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={settings.sound_enabled}
                  onChange={e => updateSetting({ sound_enabled: e.target.checked })}
                />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <h4>History Limit</h4>
                <p>Maximum number of calculations to keep (10-500)</p>
              </div>
              <input
                type="number"
                className="form-input"
                min={10}
                max={500}
                value={settings.history_limit || 100}
                onChange={e => updateSetting({ history_limit: Number(e.target.value) })}
                style={{ width: '100px' }}
              />
            </div>
          </div>

          <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
            <button className="button danger" onClick={resetToDefaults}>
              Reset to Defaults
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default SettingsPage