import { useState, useEffect } from 'react';
import { get_system_settings, update_system_settings } from '../api-client';
import type { SystemSettingsResponse, SystemSettingsUpdate } from '../types';
export default function SystemPage() {
  const [settings, setSettings] = useState<SystemSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<SystemSettingsUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const res = await get_system_settings();
      setSettings(res);
      setForm({
        late_threshold_minutes: res.late_threshold_minutes,
        qr_code_expiry_minutes: res.qr_code_expiry_minutes,
      });
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const handleSave = async () => {
    setSaving(true);
    try {
      await update_system_settings(form);
      setToast('Settings saved');
      load();
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  if (loading) return <div className="page"><div className="loading">Loading...</div></div>;
  if (!settings) return <div className="page"><div className="error">Failed to load settings</div></div>;
  return (
    <div className="page">
      <div className="page-header"><h1>System Settings</h1><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button></div>
      <div className="settings-section">
        <h2>Attendance Settings</h2>
        <div className="form-group"><label>Late Threshold (minutes)</label><input type="number" value={form.late_threshold_minutes || ''} onChange={e => setForm({ ...form, late_threshold_minutes: Number(e.target.value) })} /></div>
        <div className="form-group"><label>QR Code Expiry (minutes)</label><input type="number" value={form.qr_code_expiry_minutes || ''} onChange={e => setForm({ ...form, qr_code_expiry_minutes: Number(e.target.value) })} /></div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}