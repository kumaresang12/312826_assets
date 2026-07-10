import { useState, useEffect } from 'react'
import { get_user_profile, update_user_profile } from '../api-client'
import type { UserResponse, UserUpdateRequest } from '../types'

export function ProfilePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<UserUpdateRequest>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await get_user_profile();
        setUser(data);
        setForm({
          first_name: data.first_name,
          last_name: data.last_name,
          phone: data.phone,
          date_of_birth: data.date_of_birth || undefined,
          address: data.address || undefined
        });
      } catch (err) {
        setToast((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const updated = await update_user_profile(form);
      setUser(updated);
      setToast('Profile updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your account information</p>
      </div>

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Personal Information</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="label" htmlFor="first_name">First Name</label>
                <input
                  type="text"
                  id="first_name"
                  className="input"
                  value={form.first_name || ''}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="label" htmlFor="last_name">Last Name</label>
                <input
                  type="text"
                  id="last_name"
                  className="input"
                  value={form.last_name || ''}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  required
                />
              </div>
            </div>
            
            <div className="form-group">
              <label className="label" htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                className="input"
                value={user?.email || ''}
                disabled
              />
            </div>
            
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="label" htmlFor="phone">Phone</label>
                <input
                  type="tel"
                  id="phone"
                  className="input"
                  value={form.phone || ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="label" htmlFor="date_of_birth">Date of Birth</label>
                <input
                  type="date"
                  id="date_of_birth"
                  className="input"
                  value={form.date_of_birth || ''}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value || undefined })}
                />
              </div>
            </div>
            
            <div className="form-group">
              <label className="label" htmlFor="address">Address</label>
              <textarea
                id="address"
                className="textarea"
                value={form.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value || undefined })}
                rows={3}
              />
            </div>
            
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}