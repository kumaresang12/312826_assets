import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Save, User, Lock } from 'lucide-react';
import { updateProfile } from '../api-client';

export default function ProfilePage() {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });

  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({ name: formData.name });
      showToast('success', 'Profile updated', 'Your profile has been updated');
    } catch (error) {
      showToast('error', 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      showToast('error', 'Passwords do not match');
      return;
    }
    if (passwordData.new_password.length < 6) {
      showToast('error', 'Password must be at least 6 characters');
      return;
    }
    showToast('info', 'Password change', 'Password change is not implemented in this demo');
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Administrator',
      teacher: 'Teacher',
      student: 'Student',
      parent: 'Parent',
    };
    return labels[role] || role;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">Manage your account settings</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 'var(--space-6)' }}>
        {/* Profile Card */}
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <div
              className="avatar"
              style={{
                width: '80px',
                height: '80px',
                fontSize: 'var(--font-size-2xl)',
                margin: '0 auto var(--space-4)',
              }}
            >
              {user?.name.charAt(0).toUpperCase()}
            </div>
            <h3 style={{ fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--space-1)' }}>
              {user?.name}
            </h3>
            <span className="badge badge-primary">{getRoleLabel(user?.role || '')}</span>
            <div style={{ marginTop: 'var(--space-4)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
              {user?.email}
            </div>
            <div style={{ marginTop: 'var(--space-2)' }}>
              <span className={`badge badge-${user?.status === 'active' ? 'success' : 'gray'}`}>
                {user?.status}
              </span>
            </div>
          </div>
        </div>

        {/* Forms */}
        <div>
          {/* Profile Form */}
          <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="card-header">
              <h3 className="card-title">
                <User size={18} style={{ marginRight: 'var(--space-2)' }} />
                Personal Information
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSaveProfile}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      className="form-input"
                      value={formData.name}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      name="email"
                      className="form-input"
                      value={formData.email}
                      disabled
                    />
                    <p className="form-help">Email cannot be changed</p>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Password Form */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Lock size={18} style={{ marginRight: 'var(--space-2)' }} />
                Change Password
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleChangePassword}>
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    name="current_password"
                    className="form-input"
                    value={passwordData.current_password}
                    onChange={handlePasswordChange}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input
                      type="password"
                      name="new_password"
                      className="form-input"
                      value={passwordData.new_password}
                      onChange={handlePasswordChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm New Password</label>
                    <input
                      type="password"
                      name="confirm_password"
                      className="form-input"
                      value={passwordData.confirm_password}
                      onChange={handlePasswordChange}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-secondary">
                    <Lock size={16} />
                    Change Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
