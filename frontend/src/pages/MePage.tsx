import React, { useState, useEffect } from 'react';
import { get_current_user, update_current_user, get_users, get_roles } from '../api-client';
import type { UserResponse, UpdateProfileRequest } from '../types';
export default function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<UpdateProfileRequest>({ first_name: '', last_name: '', avatar_url: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [stats, setStats] = useState<{ totalUsers: number; totalRoles: number }>({ totalUsers: 0, totalRoles: 0 });
  useEffect(() => {
    const loadData = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
        setForm({ first_name: userData.first_name, last_name: userData.last_name, avatar_url: userData.avatar_url });
        const [usersData, rolesData] = await Promise.all([get_users({ page_size: 1 }), get_roles({ page_size: 1 })]);
        setStats({ totalUsers: usersData.total, totalRoles: rolesData.total });
      } catch (err) {
        setToast({ type: 'error', message: (err as Error).message });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await update_current_user(form);
      setUser(updated);
      setEditing(false);
      setToast({ type: 'success', message: 'Profile updated successfully' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString();
  };
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };
  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ height: 80 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div>
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.first_name}!</h1>
          <p className="page-subtitle">Here's what's happening with your account</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon primary">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </div>
          <div className="stat-card-value">{stats.totalUsers}</div>
          <div className="stat-card-label">Total Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon success">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
          </div>
          <div className="stat-card-value">{stats.totalRoles}</div>
          <div className="stat-card-label">Total Roles</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon warning">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div className="stat-card-value">{formatDate(user?.last_login_at || null).split(',')[0]}</div>
          <div className="stat-card-label">Last Login</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className={`stat-card-icon ${user?.email_verified ? 'success' : 'error'}`}>
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <div className="stat-card-value">{user?.email_verified ? 'Verified' : 'Unverified'}</div>
          <div className="stat-card-label">Email Status</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h2 className="card-title">Profile Information</h2>
          {!editing && (
            <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>Edit Profile</button>
          )}
        </div>
        <div className="card-body">
          {editing ? (
            <div style={{ maxWidth: 400 }}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name || ''}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name || ''}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://example.com/avatar.jpg"
                  value={form.avatar_url || ''}
                  onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })}
                />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button className="btn btn-secondary" onClick={() => { setEditing(false); setForm({ first_name: user?.first_name, last_name: user?.last_name, avatar_url: user?.avatar_url }); }}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start' }}>
              <div className="user-avatar" style={{ width: 80, height: 80, fontSize: 28 }}>
                {user ? getInitials(user.first_name, user.last_name) : 'U'}
              </div>
              <div className="detail-grid" style={{ flex: 1 }}>
                <div className="detail-item">
                  <div className="detail-label">Full Name</div>
                  <div className="detail-value">{user?.full_name || `${user?.first_name} ${user?.last_name}`}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email</div>
                  <div className="detail-value">{user?.email}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Role</div>
                  <div className="detail-value">{user?.role?.name || 'No role assigned'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    <span className={`status-badge ${user?.status}`}>{user?.status}</span>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email Verified</div>
                  <div className="detail-value">
                    <span className={`verified-badge ${user?.email_verified}`}>
                      {user?.email_verified ? (
                        <>
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Verified
                        </>
                      ) : (
                        <>
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          Unverified
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Member Since</div>
                  <div className="detail-value">{formatDate(user?.created_at || null)}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}