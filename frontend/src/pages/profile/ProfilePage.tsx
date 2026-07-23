import React, { useState, useEffect } from 'react';
import { Save, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getCurrentUser, updateCurrentUser } from '../../api-client';
import { UserOut, UserUpdate } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function ProfilePage() {
  const { user, login } = useAuth();
  const { showNotification } = useNotification();
  const [profile, setProfile] = useState<UserOut | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<UserUpdate>({});

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setIsLoading(true);
    try {
      const data = await getCurrentUser();
      setProfile(data);
      setFormData({ name: data.name });
    } catch (error) {
      showNotification('Failed to load profile', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const updated = await updateCurrentUser(formData);
      setProfile(updated);
      if (user) {
        const token = localStorage.getItem('auth_token');
        if (token) {
          login(token, updated);
        }
      }
      showNotification('Profile updated successfully', 'success');
    } catch (error) {
      showNotification('Failed to update profile', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">View and update your profile information</p>
        </div>
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Profile Information</h3>
          </div>
          <div className="card-body">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-4)',
                marginBottom: 'var(--space-6)',
              }}
            >
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--color-primary-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 'var(--font-size-2xl)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-primary-600)',
                }}
              >
                {profile?.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div>
                <div
                  style={{
                    fontSize: 'var(--font-size-xl)',
                    fontWeight: 'var(--font-weight-semibold)',
                  }}
                >
                  {profile?.name}
                </div>
                <div style={{ color: 'var(--color-text-secondary)', textTransform: 'capitalize' }}>
                  {profile?.role}
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Full Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="form-input"
                  value={formData.name || ''}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={profile?.email || ''}
                  disabled
                />
                <small className="form-help">Email cannot be changed</small>
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <input
                  type="text"
                  className="form-input"
                  value={profile?.role || ''}
                  disabled
                  style={{ textTransform: 'capitalize' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <input
                  type="text"
                  className="form-input"
                  value={profile?.status || ''}
                  disabled
                  style={{ textTransform: 'capitalize' }}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={isSaving}>
                <Save size={16} />
                {isSaving ? 'Saving...' : 'Update Profile'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
