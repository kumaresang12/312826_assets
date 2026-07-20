import { useState, useEffect } from 'react';
import { get_profile, update_profile } from '../api-client';
import type { ProfileResponse, UpdateProfileRequest, Theme } from '../types';
import { THEME_OPTIONS } from '../types';

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<UpdateProfileRequest>({
    name: '',
    email: '',
    timezone: 'UTC',
    theme: 'light',
    notifications_enabled: true
  });

  const commonTimezones = [
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Australia/Sydney'
  ];

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await get_profile();
      setProfile(data);
      setFormData({
        name: data.name,
        email: data.email || '',
        timezone: data.timezone,
        theme: data.theme,
        notifications_enabled: data.notifications_enabled
      });
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updatedProfile = await update_profile(formData);
      setProfile(updatedProfile);
      setToast('Profile updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your account settings and preferences</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Personal Information</h2>
          </div>
          <div className="card-content">
            <form className="form" onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Timezone</label>
                <select
                  className="form-select"
                  value={formData.timezone}
                  onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                >
                  {commonTimezones.map(tz => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Theme</label>
                <select
                  className="form-select"
                  value={formData.theme}
                  onChange={(e) => setFormData({ ...formData, theme: e.target.value as Theme })}
                >
                  {THEME_OPTIONS.map(theme => (
                    <option key={theme} value={theme}>{theme}</option>
                  ))}
                </select>
              </div>

              <div className="checkbox-wrapper">
                <input
                  type="checkbox"
                  id="notifications"
                  checked={formData.notifications_enabled}
                  onChange={(e) => setFormData({ ...formData, notifications_enabled: e.target.checked })}
                />
                <label htmlFor="notifications">Enable notifications</label>
              </div>

              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Statistics</h2>
          </div>
          <div className="card-content">
            <div style={{ marginBottom: '16px' }}>
              <div className="stat-label">Total Tasks</div>
              <div className="stat-value" style={{ fontSize: '24px' }}>{profile.total_tasks}</div>
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <div className="stat-label">Completed Tasks</div>
              <div className="stat-value" style={{ fontSize: '24px' }}>{profile.completed_tasks}</div>
            </div>

            <div>
              <div className="stat-label">Member Since</div>
              <div style={{ fontWeight: '500' }}>
                {new Date(profile.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}