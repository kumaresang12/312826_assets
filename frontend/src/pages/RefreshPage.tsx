import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { get_current_user, get_user_sessions, revoke_session, update_user, logout } from '../api-client';
import type { UserDetailResponse, SessionResponse, UpdateUserRequest } from '../types';
export default function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDetailResponse | null>(null);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ personalInfo: true, security: false, sessions: false });
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UpdateUserRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [revokingSession, setRevokingSession] = useState<string | null>(null);
  useEffect(() => {
    loadUser();
  }, []);
  const loadUser = async () => {
    try {
      const data = await get_current_user();
      setUser(data);
      localStorage.setItem('user_name', `${data.first_name} ${data.last_name}`);
      setEditForm({ email: data.email, first_name: data.first_name, last_name: data.last_name });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  const loadSessions = async () => {
    if (!user) return;
    setSessionsLoading(true);
    try {
      const data = await get_user_sessions(user.id);
      setSessions(data.items);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSessionsLoading(false);
    }
  };
  const toggleSection = (key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
    if (key === 'sessions' && !openSections.sessions && sessions.length === 0) {
      loadSessions();
    }
  };
  const handleEditSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await update_user(user.id, editForm);
      await loadUser();
      setShowEditModal(false);
      setToast({ type: 'success', message: 'Profile updated!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleRevokeSession = async (sessionId: string) => {
    if (!user || !window.confirm('Revoke this session?')) return;
    setRevokingSession(sessionId);
    try {
      await revoke_session(user.id, sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      setToast({ type: 'success', message: 'Session revoked' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setRevokingSession(null);
    }
  };
  const handleLogout = async () => {
    try {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        await logout({ refresh_token: refreshToken });
      }
    } catch (e) {
      console.error(e);
    } finally {
      localStorage.clear();
      navigate('/login');
    }
  };
  if (loading) {
    return <div className="card"><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /></div>;
  }
  if (!user) {
    return <div className="card"><p>Failed to load profile</p></div>;
  }
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>}
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">Manage your account settings</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit Profile</button>
          <Link to="/change-password" className="btn btn-secondary">Change Password</Link>
          <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
        </div>
      </div>
      <div className="collapsible">
        <div className="collapsible-header" onClick={() => toggleSection('personalInfo')}>
          <span className="collapsible-title">Personal Information</span>
          <span className={`collapsible-icon ${openSections.personalInfo ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.personalInfo && (
          <div className="collapsible-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">First Name</div>
                <div className="detail-value">{user.first_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Last Name</div>
                <div className="detail-value">{user.last_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">{user.email}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email Verified</div>
                <div className="detail-value">
                  <span className={`pill ${user.email_verified ? 'pill-success' : 'pill-orange'}`}>
                    {user.email_verified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Role</div>
                <div className="detail-value">{user.role?.name || '-'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`pill ${user.status === 'active' ? 'pill-success' : user.status === 'pending' ? 'pill-warning' : user.status === 'suspended' ? 'pill-error' : 'pill-gray'}`}>
                    {user.status}
                  </span>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Last Login</div>
                <div className="detail-value">{user.last_login_at ? new Date(user.last_login_at).toLocaleString() : '-'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Member Since</div>
                <div className="detail-value">{new Date(user.created_at).toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="collapsible">
        <div className="collapsible-header" onClick={() => toggleSection('security')}>
          <span className="collapsible-title">Security & Permissions</span>
          <span className={`collapsible-icon ${openSections.security ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.security && (
          <div className="collapsible-content">
            <div className="detail-label" style={{ marginBottom: '12px' }}>Your Permissions</div>
            {user.permissions.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {user.permissions.map(p => (
                  <span key={p} className="pill pill-info">{p}</span>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>No permissions assigned</p>
            )}
          </div>
        )}
      </div>
      <div className="collapsible">
        <div className="collapsible-header" onClick={() => toggleSection('sessions')}>
          <span className="collapsible-title">Active Sessions</span>
          <span className={`collapsible-icon ${openSections.sessions ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.sessions && (
          <div className="collapsible-content">
            {sessionsLoading ? (
              <div><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /></div>
            ) : sessions.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No active sessions</p>
            ) : (
              <div className="session-list">
                {sessions.map(session => (
                  <div key={session.id} className="session-item">
                    <div className="session-info">
                      <div className="session-device">{session.user_agent || 'Unknown Device'}</div>
                      <div className="session-meta">
                        IP: {session.ip_address} • Created: {new Date(session.created_at).toLocaleString()}
                      </div>
                    </div>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRevokeSession(session.id)}
                      disabled={revokingSession === session.id}
                    >
                      {revokingSession === session.id ? 'Revoking...' : 'Revoke'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Profile</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.first_name || ''}
                  onChange={e => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.last_name || ''}
                  onChange={e => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.email || ''}
                  onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}