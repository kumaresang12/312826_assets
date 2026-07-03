import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_user_preferences, update_user_preferences } from '../api-client';
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from '../types';
import type { UserPreferences, UpdatePreferencesRequest } from '../types';

export default function PreferencesPage() {
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [form, setForm] = useState<UpdatePreferencesRequest>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id;

  useEffect(() => {
    if (!userId) {
      navigate('/login');
      return;
    }
    loadPreferences();
  }, [userId, navigate]);

  const loadPreferences = async () => {
    try {
      const data = await get_user_preferences(userId);
      setPreferences(data);
      setForm({
        email_notifications: data.email_notifications,
        sms_notifications: data.sms_notifications,
        push_notifications: data.push_notifications,
        language: data.language,
        timezone: data.timezone,
        theme: data.theme,
        accessibility_large_text: data.accessibility_large_text,
        accessibility_high_contrast: data.accessibility_high_contrast,
        two_factor_enabled: data.two_factor_enabled
      });
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_user_preferences(userId, form);
      setPreferences(updated);
      if (form.theme) {
        document.body.setAttribute('data-theme', form.theme);
        localStorage.setItem('theme', form.theme);
      }
      setToast('Preferences updated successfully!');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = (theme: string) => {
    setForm({ ...form, theme: theme as any });
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  };

  if (loading) {
    return <div className="loading">Loading preferences...</div>;
  }

  if (!preferences) {
    return <div className="empty-state">Preferences not found</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Account Preferences</h2>
        </div>

        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            <div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Notifications</h3>
              <div className="checkbox-list">
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={form.email_notifications ?? false}
                    onChange={(e) => setForm({ ...form, email_notifications: e.target.checked })}
                  />
                  <label>Email Notifications</label>
                </div>
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={form.sms_notifications ?? false}
                    onChange={(e) => setForm({ ...form, sms_notifications: e.target.checked })}
                  />
                  <label>SMS Notifications</label>
                </div>
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={form.push_notifications ?? false}
                    onChange={(e) => setForm({ ...form, push_notifications: e.target.checked })}
                  />
                  <label>Push Notifications</label>
                </div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Display</h3>
              <div className="form-group">
                <label className="form-label">Language</label>
                <select
                  className="form-select"
                  value={form.language || 'en'}
                  onChange={(e) => setForm({ ...form, language: e.target.value as any })}
                >
                  {LANGUAGE_OPTIONS.map(lang => (
                    <option key={lang} value={lang}>
                      {lang.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Theme</label>
                <select
                  className="form-select"
                  value={form.theme || 'light'}
                  onChange={(e) => handleThemeChange(e.target.value)}
                >
                  {THEME_OPTIONS.map(theme => (
                    <option key={theme} value={theme}>
                      {theme.charAt(0).toUpperCase() + theme.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Timezone</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.timezone || ''}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                  placeholder="America/New_York"
                />
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Accessibility</h3>
              <div className="checkbox-list">
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={form.accessibility_large_text ?? false}
                    onChange={(e) => setForm({ ...form, accessibility_large_text: e.target.checked })}
                  />
                  <label>Large Text</label>
                </div>
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={form.accessibility_high_contrast ?? false}
                    onChange={(e) => setForm({ ...form, accessibility_high_contrast: e.target.checked })}
                  />
                  <label>High Contrast</label>
                </div>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Security</h3>
              <div className="checkbox-list">
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={form.two_factor_enabled ?? false}
                    onChange={(e) => setForm({ ...form, two_factor_enabled: e.target.checked })}
                  />
                  <label>Two-Factor Authentication</label>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: '2rem' }}>
            {saving ? 'Saving Preferences...' : 'Save Preferences'}
          </button>
        </form>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}