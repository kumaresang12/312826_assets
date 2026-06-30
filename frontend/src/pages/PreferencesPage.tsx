import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_notification_preferences, update_notification_preferences } from '../api-client';
import type { NotificationPreferencesResponse, UpdatePreferencesRequest } from '../types';
export default function PreferencesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState<NotificationPreferencesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<UpdatePreferencesRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_notification_preferences(id);
        setPreferences(data);
        setForm({
          email_notifications: data.email_notifications,
          sms_notifications: data.sms_notifications,
          marketing_consent: data.marketing_consent
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_notification_preferences(id, form);
      setPreferences(updated);
      setToast('Preferences updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="card"><p>Loading...</p></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>{error}</p></div>;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <h1>Notification Preferences</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-checkbox">
            <input type="checkbox" checked={form.email_notifications ?? false}
              onChange={e => setForm({ ...form, email_notifications: e.target.checked })} />
            Email Notifications
          </label>
        </div>
        <div className="form-group">
          <label className="form-checkbox">
            <input type="checkbox" checked={form.sms_notifications ?? false}
              onChange={e => setForm({ ...form, sms_notifications: e.target.checked })} />
            SMS Notifications
          </label>
        </div>
        <div className="form-group">
          <label className="form-checkbox">
            <input type="checkbox" checked={form.marketing_consent ?? false}
              onChange={e => setForm({ ...form, marketing_consent: e.target.checked })} />
            Marketing Communications
          </label>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ marginTop: '1rem' }}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}