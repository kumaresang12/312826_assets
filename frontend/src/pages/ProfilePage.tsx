import { useState, useEffect } from 'react';
import { get_user_profile, update_user_profile } from '../api-client';
import type { UserProfileResponse, UserProfileUpdateRequest } from '../types';

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<UserProfileUpdateRequest>({ first_name: '', last_name: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_user_profile();
        setProfile(data);
        setForm({ first_name: data.first_name, last_name: data.last_name });
      } catch (err) {
        setError((err as Error).message);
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
      const updated = await update_user_profile(form);
      setProfile(updated);
      setToast('Profile updated successfully');
      setForm({ ...form, current_password: '', new_password: '' });
      setShowPassword(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><div className="toast toast-error" style={{ position: 'static' }}>{error}</div></div>;
  if (!profile) return null;

  return (
    <div style={{ maxWidth: '600px' }}>
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1.5rem' }}>My Profile</h2>
        <div className="profile-section">
          <div className="detail-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{profile.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Role</div>
              <div className="detail-value"><span className="pill pill-info">{profile.role}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Member Since</div>
              <div className="detail-value">{new Date(profile.created_at).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="profile-section">
            <div className="profile-section-title">Personal Information</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input type="text" className="form-input" value={form.first_name || ''}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input type="text" className="form-input" value={form.last_name || ''}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="profile-section">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowPassword(!showPassword)}
              style={{ marginBottom: '1rem' }}>
              {showPassword ? '− Hide Password Fields' : '+ Change Password'}
            </button>
            {showPassword && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input type="password" className="form-input" value={form.current_password || ''}
                    onChange={(e) => setForm({ ...form, current_password: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password (min 8 chars)</label>
                  <input type="password" className="form-input" minLength={8} value={form.new_password || ''}
                    onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
                </div>
              </div>
            )}
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </form>
      </div>
      {toast && <div className={`toast ${toast.includes('success') ? 'toast-success' : ''}`}>{toast}</div>}
    </div>
  );
}