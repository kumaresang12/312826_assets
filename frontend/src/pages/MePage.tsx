import { useState, useEffect } from 'react';
import { get_current_user, update_current_user } from '../api-client';
import type { UserResponse, UserUpdateRequest } from '../types';
export default function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState<UserUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadUser();
  }, []);
  const loadUser = async () => {
    setLoading(true);
    try {
      const data = await get_current_user();
      setUser(data);
      setFormData({ name: data.name, email: data.email });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_current_user(formData);
      setUser(updated);
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading profile...</div>;
  if (error && !user) return <div className="error-message">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        {!editing && <button className="btn btn-primary" onClick={() => setEditing(true)}>Edit Profile</button>}
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <div className="card-body">
          {editing ? (
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email || ''}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : user ? (
            <div>
              <p><strong>Name:</strong> {user.name}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Member since:</strong> {new Date(user.created_at).toLocaleDateString()}</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}