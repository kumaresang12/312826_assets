import { useState, useEffect } from 'react';
import { get_email_settings, update_email_settings } from '../api-client';
import type { EmailSettingsUpdate } from '../types';
export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<EmailSettingsUpdate>({ user_id: 'current-user-id' });
  const userId = 'current-user-id';
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_email_settings(userId);
        setForm({
          user_id: userId,
          task_assigned: data.task_assigned,
          task_updated: data.task_updated,
          task_commented: data.task_commented,
          daily_digest: data.daily_digest
        });
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const handleSave = async () => {
    try {
      await update_email_settings(form);
      setToast('Settings saved');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1>Settings</h1>
      </div>
      <div className="settings-form">
        <h2>Email Notifications</h2>
        <label><input type="checkbox" checked={form.task_assigned || false} onChange={(e) => setForm({ ...form, task_assigned: e.target.checked })} /> Task Assigned Notifications</label>
        <label><input type="checkbox" checked={form.task_updated || false} onChange={(e) => setForm({ ...form, task_updated: e.target.checked })} /> Task Updated Notifications</label>
        <label><input type="checkbox" checked={form.task_commented || false} onChange={(e) => setForm({ ...form, task_commented: e.target.checked })} /> Task Commented Notifications</label>
        <label><input type="checkbox" checked={form.daily_digest || false} onChange={(e) => setForm({ ...form, daily_digest: e.target.checked })} /> Daily Digest</label>
        <button onClick={handleSave}>Save Settings</button>
      </div>
    </div>
  );
}