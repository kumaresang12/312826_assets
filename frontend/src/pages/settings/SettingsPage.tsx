import React, { useState } from 'react';
import { User, Lock, Bell, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Avatar from '../../components/common/Avatar';

export default function SettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'notifications'>('profile');
  const [isSaving, setIsSaving] = useState(false);

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
  });

  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [notifications, setNotifications] = useState({
    email_attendance: true,
    email_leave: true,
    email_reports: false,
    push_attendance: true,
    push_leave: true,
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      // API call would go here
      await new Promise((resolve) => setTimeout(resolve, 500));
      showToast('success', 'Success', 'Profile updated successfully');
    } catch (error) {
      showToast('error', 'Error', 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      showToast('error', 'Error', 'Passwords do not match');
      return;
    }
    if (passwordData.new_password.length < 8) {
      showToast('error', 'Error', 'Password must be at least 8 characters');
      return;
    }
    setIsSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      showToast('success', 'Success', 'Password changed successfully');
      setPasswordData({ current_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      showToast('error', 'Error', 'Failed to change password');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNotifications = async () => {
    setIsSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      showToast('success', 'Success', 'Notification preferences saved');
    } catch (error) {
      showToast('error', 'Error', 'Failed to save preferences');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div><h1 className="page-title">Settings</h1><p className="page-subtitle">Manage your account settings</p></div>
      </div>
      <div className="settings-layout">
        <div className="settings-sidebar">
          <nav className="settings-nav">
            <button className={`settings-nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}><User size={20} />Profile</button>
            <button className={`settings-nav-item ${activeTab === 'password' ? 'active' : ''}`} onClick={() => setActiveTab('password')}><Lock size={20} />Password</button>
            <button className={`settings-nav-item ${activeTab === 'notifications' ? 'active' : ''}`} onClick={() => setActiveTab('notifications')}><Bell size={20} />Notifications</button>
          </nav>
        </div>
        <div className="settings-content">
          {activeTab === 'profile' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Profile Information</h3></div>
              <div className="card-body">
                <form onSubmit={handleSaveProfile}>
                  <div className="flex items-center gap-6 mb-6">
                    <Avatar name={user?.name || ''} size="xl" />
                    <div><h4 className="font-semibold">{user?.name}</h4><p className="text-muted capitalize">{user?.role}</p></div>
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input type="text" className="form-input" value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email Address</label>
                      <input type="email" className="form-input" value={profileData.email} onChange={(e) => setProfileData({ ...profileData, email: e.target.value })} disabled />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number</label>
                      <input type="tel" className="form-input" value={profileData.phone} onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })} placeholder="+1234567890" />
                    </div>
                  </div>
                  <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={isSaving}><Save size={16} />{isSaving ? 'Saving...' : 'Save Changes'}</button></div>
                </form>
              </div>
            </div>
          )}
          {activeTab === 'password' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Change Password</h3></div>
              <div className="card-body">
                <form onSubmit={handleChangePassword}>
                  <div className="form-stack">
                    <div className="form-group">
                      <label className="form-label">Current Password</label>
                      <input type="password" className="form-input" value={passwordData.current_password} onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">New Password</label>
                      <input type="password" className="form-input" value={passwordData.new_password} onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })} />
                      <span className="form-hint">Minimum 8 characters</span>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Confirm New Password</label>
                      <input type="password" className="form-input" value={passwordData.confirm_password} onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={isSaving}><Lock size={16} />{isSaving ? 'Changing...' : 'Change Password'}</button></div>
                </form>
              </div>
            </div>
          )}
          {activeTab === 'notifications' && (
            <div className="card">
              <div className="card-header"><h3 className="card-title">Notification Preferences</h3></div>
              <div className="card-body">
                <div className="notification-settings">
                  <h4 className="font-semibold mb-4">Email Notifications</h4>
                  <div className="checkbox-group">
                    <label className="checkbox-label"><input type="checkbox" checked={notifications.email_attendance} onChange={(e) => setNotifications({ ...notifications, email_attendance: e.target.checked })} />Attendance alerts</label>
                    <label className="checkbox-label"><input type="checkbox" checked={notifications.email_leave} onChange={(e) => setNotifications({ ...notifications, email_leave: e.target.checked })} />Leave request updates</label>
                    <label className="checkbox-label"><input type="checkbox" checked={notifications.email_reports} onChange={(e) => setNotifications({ ...notifications, email_reports: e.target.checked })} />Weekly reports</label>
                  </div>
                  <h4 className="font-semibold mb-4 mt-6">Push Notifications</h4>
                  <div className="checkbox-group">
                    <label className="checkbox-label"><input type="checkbox" checked={notifications.push_attendance} onChange={(e) => setNotifications({ ...notifications, push_attendance: e.target.checked })} />Attendance alerts</label>
                    <label className="checkbox-label"><input type="checkbox" checked={notifications.push_leave} onChange={(e) => setNotifications({ ...notifications, push_leave: e.target.checked })} />Leave request updates</label>
                  </div>
                </div>
                <div className="form-actions"><button className="btn btn-primary" onClick={handleSaveNotifications} disabled={isSaving}><Save size={16} />{isSaving ? 'Saving...' : 'Save Preferences'}</button></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
