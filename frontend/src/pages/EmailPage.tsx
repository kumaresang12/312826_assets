import { useState, useEffect } from 'react';
import { get_email_settings, update_email_settings } from '../api-client';
import type { EmailSettingsResponse, EmailSettingsUpdateRequest } from '../types';
export default function EmailPage() {
  const [settings, setSettings] = useState<EmailSettingsResponse | null>(null);
  const [form, setForm] = useState<EmailSettingsUpdateRequest>({
    user_id: '',
    digest_frequency: 'daily'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [userId, setUserId] = useState('');
  const loadSettings = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await get_email_settings(userId);
      setSettings(res);
      setForm({
        user_id: res.user_id,
        digest_frequency: res.digest_frequency
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadSettings();
  }, [userId]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await update_email_settings(form);
      setSettings(res);
      setToast('Settings updated');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="page">
      <h1>Email Settings</h1>
      {toast && <div className="toast">{toast}</div>}
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input
          type="text"
          placeholder="User ID"
          value={userId}
          onChange={e => setUserId(e.target.value)}
        />
        <button onClick={loadSettings}>Load</button>
      </div>
      {settings && (
        <form onSubmit={handleSubmit}>
          <label>
            Digest Frequency
            <select value={form.digest_frequency} onChange={e => setForm({ ...form, digest_frequency: e.target.value as 'daily' | 'weekly' | 'none' })}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="none">None</option>
            </select>
          </label>
          <button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Settings'}</button>
        </form>
      )}
    </div>
  );
}