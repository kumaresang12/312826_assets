import { useState, useEffect } from 'react';
import { get_notification_preferences, update_notification_preferences } from '../api-client';
import type { NotificationPreferencesResponse, NotificationPreferencesUpdateRequest } from '../types';
export default function NotificationsPage() {
  const [prefs, setPrefs] = useState<NotificationPreferencesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      try { const p = await get_notification_preferences(); setPrefs(p); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleChange = async (update: NotificationPreferencesUpdateRequest) => {
    setSaving(true);
    try {
      const updated = await update_notification_preferences(update);
      setPrefs(updated);
      setToast({ msg: 'Preferences saved', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="spinner" />;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  return (
    <div>
      <h2 className="page-title" style={{ marginBottom: 24 }}>Notification Preferences</h2>
      <div className="card">
        <div className="settings-row">
          <div><div className="settings-label">Email Notifications</div></div>
          <div className={`toggle ${prefs?.email_notifications ? 'active' : ''}`} onClick={() => !saving && handleChange({ email_notifications: !prefs?.email_notifications })} />
        </div>
        <div className="settings-row">
          <div><div className="settings-label">Push Notifications</div></div>
          <div className={`toggle ${prefs?.push_notifications ? 'active' : ''}`} onClick={() => !saving && handleChange({ push_notifications: !prefs?.push_notifications })} />
        </div>
        <div className="settings-row">
          <div><div className="settings-label">User Activity Alerts</div></div>
          <div className={`toggle ${prefs?.user_activity_alerts ? 'active' : ''}`} onClick={() => !saving && handleChange({ user_activity_alerts: !prefs?.user_activity_alerts })} />
        </div>
        <div className="settings-row">
          <div><div className="settings-label">Security Alerts</div></div>
          <div className={`toggle ${prefs?.security_alerts ? 'active' : ''}`} onClick={() => !saving && handleChange({ security_alerts: !prefs?.security_alerts })} />
        </div>
        <div className="settings-row">
          <div><div className="settings-label">Weekly Digest</div></div>
          <div className={`toggle ${prefs?.weekly_digest ? 'active' : ''}`} onClick={() => !saving && handleChange({ weekly_digest: !prefs?.weekly_digest })} />
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}