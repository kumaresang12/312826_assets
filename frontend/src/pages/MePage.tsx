import { useEffect, useState } from 'react';
import { get_current_user, update_current_user } from '../api-client';
import type { UserResponse, UserUpdateRequest } from '../types';
export default function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserUpdateRequest>({ name: '', phone: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
        setForm({ name: data.name, phone: data.phone });
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_current_user(form);
      setUser(updated);
      setToast('Profile updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="card">Loading...</div>;
  return (
    <div>
      <div className="page-header"><h1>My Profile</h1></div>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={user?.email || ''} disabled />
          </div>
          <div className="form-group">
            <label>Role</label>
            <input type="text" value={user?.role || ''} disabled />
          </div>
          <div className="form-group">
            <label>Name</label>
            <input type="text" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input type="tel" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </form>
      </div>
      {toast && <div className="toast success">{toast}</div>}
    </div>
  );
}