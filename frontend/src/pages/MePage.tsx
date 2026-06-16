import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App';
import { update_current_user } from '../api-client';
import type { UpdateProfileRequest } from '../types';
export default function MePage() {
  const { user, setUser } = useContext(AuthContext);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<UpdateProfileRequest>({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    avatar_url: user?.avatar_url || ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const handleSave = async () => {
    if (!form.first_name || !form.last_name) {
      setError('First name and last name are required');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const updated = await update_current_user(form);
      setUser(updated);
      setEditing(false);
      setToast('Profile updated successfully');
      setTimeout(() => setToast(''), 3000);
    } catch (err) {
      setError((err as Error).message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };
  const handleCancel = () => {
    setForm({
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      avatar_url: user?.avatar_url || ''
    });
    setEditing(false);
    setError('');
  };
  const getInitials = () => {
    return `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`.toUpperCase() || 'U';
  };
  const formatDate = (date?: string | null) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };
  const getStatusPill = (status?: string) => {
    if (status === 'active') return <span className="pill pill-success">Active</span>;
    if (status === 'inactive') return <span className="pill pill-default">Inactive</span>;
    if (status === 'pending') return <span className="pill pill-warning">Pending</span>;
    return <span className="pill pill-default">{status}</span>;
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Manage your account settings</p>
        </div>
        {!editing && (
          <button className="btn btn-primary" onClick={() => setEditing(true)}>Edit Profile</button>
        )}
      </div>
      {toast && (
        <div className="toast-container">
          <div className="toast toast-success">{toast}</div>
        </div>
      )}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon purple">👤</div>
          <div className="stat-value">{user?.role?.name || 'User'}</div>
          <div className="stat-label">Your Role</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">✅</div>
          <div className="stat-value">{user?.email_verified ? 'Verified' : 'Unverified'}</div>
          <div className="stat-label">Email Status</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">🔑</div>
          <div className="stat-value">{user?.permissions?.length || 0}</div>
          <div className="stat-label">Permissions</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">🕐</div>
          <div className="stat-value" style={{ fontSize: 16 }}>{formatDate(user?.last_login_at)}</div>
          <div className="stat-label">Last Login</div>
        </div>
      </div>
      <div className="card">
        <div className="profile-header">
          <div className="profile-avatar">{getInitials()}</div>
          <div className="profile-info">
            <h2>{user?.first_name} {user?.last_name}</h2>
            <p>{user?.email}</p>
          </div>
          {getStatusPill(user?.status)}
        </div>
        {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}
        {editing ? (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Avatar URL (optional)</label>
              <input
                type="url"
                className="form-input"
                placeholder="https://example.com/avatar.jpg"
                value={form.avatar_url || ''}
                onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })}
              />
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
              <button className="btn btn-secondary" onClick={handleCancel}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        ) : (
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{user?.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Role</div>
              <div className="detail-value">{user?.role?.name || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(user?.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email Verified</div>
              <div className="detail-value">
                {user?.email_verified ? (
                  <span className="badge badge-success">✓ Verified</span>
                ) : (
                  <span className="badge badge-error">✗ Not Verified</span>
                )}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Member Since</div>
              <div className="detail-value">{formatDate(user?.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{formatDate(user?.updated_at)}</div>
            </div>
          </div>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Quick Actions</h3>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/profile/change-password" className="btn btn-secondary">🔒 Change Password</Link>
          <Link to="/profile/sessions" className="btn btn-secondary">🖥️ Manage Sessions</Link>
        </div>
      </div>
      {user?.permissions && user.permissions.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Your Permissions</h3>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {user.permissions.map((perm, idx) => (
              <span key={idx} className="pill pill-info">{perm}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}