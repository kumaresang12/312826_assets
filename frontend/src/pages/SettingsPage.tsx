import { useState, useEffect } from 'react';
import { get_settings, update_settings, get_notification_preferences, update_notification_preferences } from '../api-client';
import type { SettingsResponse, SettingsUpdateRequest, NotificationPreferencesResponse, NotificationPreferencesUpdateRequest } from '../types';
import { THEME_OPTIONS, LANGUAGE_OPTIONS, DATE_FORMAT_OPTIONS } from '../types';
export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [notifications, setNotifications] = useState<NotificationPreferencesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, n] = await Promise.all([get_settings(), get_notification_preferences()]);
      setSettings(s);
      setNotifications(n);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSettingsChange = async (update: SettingsUpdateRequest) => {
    setSaving(true);
    try {
      const updated = await update_settings(update);
      setSettings(updated);
      setToast({ msg: 'Settings saved', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  const handleNotificationChange = async (update: NotificationPreferencesUpdateRequest) => {
    setSaving(true);
    try {
      const updated = await update_notification_preferences(update);
      setNotifications(updated);
      setToast({ msg: 'Preferences saved', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="spinner" />;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  return (
    <div>
      <h2 className="page-title" style={{ marginBottom: 24 }}>Settings</h2>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="settings-section">
          <h3 className="settings-title">Appearance</h3>
          <div className="settings-row">
            <div><div className="settings-label">Theme</div><div className="settings-desc">Choose your preferred color scheme</div></div>
            <select className="form-select" style={{ width: 140 }} value={settings?.theme || 'system'} onChange={e => handleSettingsChange({ theme: e.target.value as SettingsUpdateRequest['theme'] })} disabled={saving}>
              {THEME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Language</div><div className="settings-desc">Select your language</div></div>
            <select className="form-select" style={{ width: 140 }} value={settings?.language || 'en'} onChange={e => handleSettingsChange({ language: e.target.value as SettingsUpdateRequest['language'] })} disabled={saving}>
              {LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
            </select>
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Date Format</div><div className="settings-desc">How dates are displayed</div></div>
            <select className="form-select" style={{ width: 140 }} value={settings?.date_format || 'MM/DD/YYYY'} onChange={e => handleSettingsChange({ date_format: e.target.value as SettingsUpdateRequest['date_format'] })} disabled={saving}>
              {DATE_FORMAT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Timezone</div><div className="settings-desc">Your local timezone</div></div>
            <input type="text" className="form-input" style={{ width: 180 }} value={settings?.timezone || ''} onChange={e => handleSettingsChange({ timezone: e.target.value })} disabled={saving} placeholder="e.g. America/New_York" />
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Sidebar Collapsed</div><div className="settings-desc">Start with sidebar collapsed</div></div>
            <div className={`toggle ${settings?.sidebar_collapsed ? 'active' : ''}`} onClick={() => !saving && handleSettingsChange({ sidebar_collapsed: !settings?.sidebar_collapsed })} />
          </div>
        </div>
      </div>
      <div className="card">
        <div className="settings-section">
          <h3 className="settings-title">Notifications</h3>
          <div className="settings-row">
            <div><div className="settings-label">Email Notifications</div><div className="settings-desc">Receive updates via email</div></div>
            <div className={`toggle ${notifications?.email_notifications ? 'active' : ''}`} onClick={() => !saving && handleNotificationChange({ email_notifications: !notifications?.email_notifications })} />
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Push Notifications</div><div className="settings-desc">Browser push notifications</div></div>
            <div className={`toggle ${notifications?.push_notifications ? 'active' : ''}`} onClick={() => !saving && handleNotificationChange({ push_notifications: !notifications?.push_notifications })} />
          </div>
          <div className="settings-row">
            <div><div className="settings-label">User Activity Alerts</div><div className="settings-desc">Get notified of user actions</div></div>
            <div className={`toggle ${notifications?.user_activity_alerts ? 'active' : ''}`} onClick={() => !saving && handleNotificationChange({ user_activity_alerts: !notifications?.user_activity_alerts })} />
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Security Alerts</div><div className="settings-desc">Important security notifications</div></div>
            <div className={`toggle ${notifications?.security_alerts ? 'active' : ''}`} onClick={() => !saving && handleNotificationChange({ security_alerts: !notifications?.security_alerts })} />
          </div>
          <div className="settings-row">
            <div><div className="settings-label">Weekly Digest</div><div className="settings-desc">Summary of weekly activity</div></div>
            <div className={`toggle ${notifications?.weekly_digest ? 'active' : ''}`} onClick={() => !saving && handleNotificationChange({ weekly_digest: !notifications?.weekly_digest })} />
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}