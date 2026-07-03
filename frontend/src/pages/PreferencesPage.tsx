import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { NotificationPreferences, UpdatePreferencesRequest, NOTIFICATION_CHANNEL_OPTIONS, ALERT_CHANNEL_OPTIONS } from '../types';
import { get_notification_preferences, update_notification_preferences } from '../api-client';

function PreferencesPage() {
  const { student_id } = useParams<{ student_id: string }>();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (student_id) {
      loadPreferences();
    }
  }, [student_id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPreferences = async () => {
    if (!student_id) return;
    try {
      setLoading(true);
      const prefs = await get_notification_preferences(student_id);
      setPreferences(prefs);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (updates: Partial<UpdatePreferencesRequest>) => {
    if (!student_id || !preferences) return;
    try {
      setUpdating(true);
      const updated = await update_notification_preferences(student_id, updates);
      setPreferences(updated);
      setToast('Preferences updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner"></div>
        Loading preferences...
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">
        Error loading preferences: {error}
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">No preferences found</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notification Preferences</h1>
        <p className="page-subtitle">Configure notification settings for student {student_id}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Alert Settings</h2>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">
              <input
                type="checkbox"
                checked={preferences.absence_alerts_enabled}
                onChange={(e) => updatePreference({ absence_alerts_enabled: e.target.checked })}
                disabled={updating}
              />
              Enable Absence Alerts
            </label>
          </div>

          {preferences.absence_alerts_enabled && (
            <div className="form-group">
              <label className="form-label">Absence Alert Channel</label>
              <select
                value={preferences.absence_alert_channel}
                onChange={(e) => updatePreference({ absence_alert_channel: e.target.value as any })}
                disabled={updating}
              >
                {ALERT_CHANNEL_OPTIONS.map(channel => (
                  <option key={channel} value={channel}>{channel}</option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">
              <input
                type="checkbox"
                checked={preferences.tardy_alerts_enabled}
                onChange={(e) => updatePreference({ tardy_alerts_enabled: e.target.checked })}
                disabled={updating}
              />
              Enable Tardy Alerts
            </label>
          </div>

          {preferences.tardy_alerts_enabled && (
            <div className="form-group">
              <label className="form-label">Tardy Alert Channel</label>
              <select
                value={preferences.tardy_alert_channel}
                onChange={(e) => updatePreference({ tardy_alert_channel: e.target.value as any })}
                disabled={updating}
              >
                {ALERT_CHANNEL_OPTIONS.map(channel => (
                  <option key={channel} value={channel}>{channel}</option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">
              <input
                type="checkbox"
                checked={preferences.weekly_summary_enabled}
                onChange={(e) => updatePreference({ weekly_summary_enabled: e.target.checked })}
                disabled={updating}
              />
              Enable Weekly Summary
            </label>
          </div>

          {preferences.weekly_summary_enabled && (
            <div className="form-group">
              <label className="form-label">Weekly Summary Channel</label>
              <select
                value={preferences.weekly_summary_channel}
                onChange={(e) => updatePreference({ weekly_summary_channel: e.target.value as any })}
                disabled={updating}
              >
                {NOTIFICATION_CHANNEL_OPTIONS.map(channel => (
                  <option key={channel} value={channel}>{channel}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}

export default PreferencesPage;