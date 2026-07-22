import React, { useState, useEffect } from 'react';
import type { UserResponse, UserUpdate } from '../types';
import { get_user_profile, update_user_profile } from '../api-client';

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<UserUpdate>({
    first_name: '',
    last_name: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await get_user_profile();
      setProfile(response);
      setForm({
        first_name: response.first_name,
        last_name: response.last_name,
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const updated = await update_user_profile(form);
      setProfile(updated);
      setToast('Profile updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your account information</p>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <div className="card-header">
          <h2 className="card-title">Account Information</h2>
        </div>
        <div className="card-content">
          {profile && (
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ padding: '1rem', backgroundColor: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Email Address
                </div>
                <div style={{ fontWeight: '500' }}>{profile.email}</div>
              </div>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: '1fr 1fr', 
                gap: '1rem',
                marginTop: '1rem'
              }}>
                <div style={{ padding: '1rem', backgroundColor: 'var(--background)', borderRadius: 'var(--radius)' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Account Created
                  </div>
                  <div style={{ fontWeight: '500' }}>
                    {new Date(profile.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ padding: '1rem', backgroundColor: 'var(--background)', borderRadius: 'var(--radius)' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Last Updated
                  </div>
                  <div style={{ fontWeight: '500' }}>
                    {new Date(profile.updated_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <h3 style={{ margin: '0 0 1rem 0' }}>Update Information</h3>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    name="first_name"
                    className="form-input"
                    value={form.first_name || ''}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    name="last_name"
                    className="form-input"
                    value={form.last_name || ''}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
                style={{ justifySelf: 'start' }}
              >
                {saving ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button
            style={{ float: 'right', background: 'none', border: 'none' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}