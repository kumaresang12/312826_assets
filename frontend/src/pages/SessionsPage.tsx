import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, get_user_sessions, revoke_session, update_user, list_roles } from '../api-client';
import type { UserDetailResponse, SessionResponse, RoleResponse, UpdateUserRequest, UserStatus } from '../types';
import { USER_STATUS_OPTIONS } from '../types';
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDetailResponse | null>(null);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UpdateUserRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [revokingSession, setRevokingSession] = useState<string | null>(null);
  useEffect(() => {
    if (id) {
      loadUser();
      loadRoles();
    }
  }, [id]);
  const loadUser = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_user(id);
      setUser(data);
      setEditForm({ email: data.email, first_name: data.first_name, last_name: data.last_name, role_id: data.role?.id, status: data.status });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  const loadRoles = async () => {
    try {
      const data = await list_roles({ page_size: 100 });
      setRoles(data.items);
    } catch (err) {
      console.error(err);
    }
  };
  const loadSessions = async () => {
    if (!id) return;
    setSessionsLoading(true);
    try {
      const data = await get_user_sessions(id);
      setSessions(data.items);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSessionsLoading(false);
    }
  };
  const toggleSessions = () => {
    setSessionsOpen(!sessionsOpen);
    if (!sessionsOpen && sessions.length === 0) {
      loadSessions();
    }
  };
  const handleEditSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_user(id, editForm);
      await loadUser();
      setShowEditModal(false);
      setToast({ type: 'success', message: 'User updated!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleRevokeSession = async (sessionId: string) => {
    if (!id || !window.confirm('Revoke this session?')) return;
    setRevokingSession(sessionId);
    try {
      await revoke_session(id, sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      setToast({ type: 'success', message: 'Session revoked!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setRevokingSession(null);
    }
  };
  if (loading) {
    return <div className="card"><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /></div>;
  }
  if (!user) {
    return <div className="card"><p>User not found</p></div>;
  }
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>}
      <button className="back-btn" onClick={() => navigate('/users')}>← Back to Users</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">{user.first_name} {user.last_name}</h1>
          <p className="page-subtitle">{user.email}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit User</button>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">User Details</h2>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">User ID</div>
            <div className="detail-value" style={{ fontSize: '12px', fontFamily: 'monospace' }}>{user.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{user.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">First Name</div>
            <div className="detail-value">{user.first_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Last Name</div>
            <div className="detail-value">{user.last_name}</div>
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
            <div className="detail-label">Last Login</div>
            <div className="detail-value">{user.last_login_at ? new Date(user.last_login_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(user.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(user.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Permissions</h2>
        </div>
        {user.permissions.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {user.permissions.map(p => <span key={p} className="pill pill-info">{p}</span>)}
          </div>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>No permissions assigned</p>
        )}
      </div>
      <div className="collapsible">
        <div className="collapsible-header" onClick={toggleSessions}>
          <span className="collapsible-title">Sessions ({sessions.length})</span>
          <span className={`collapsible-icon ${sessionsOpen ? 'open' : ''}`}>▼</span>
        </div>
        {sessionsOpen && (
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
                        IP: {session.ip_address} • Created: {new Date(session.created_at).toLocaleString()} • Expires: {new Date(session.expires_at).toLocaleString()}
                      </div>
                    </div>
                    <button className="btn btn-danger btn-sm" onClick={() => handleRevokeSession(session.id)} disabled={revokingSession === session.id}>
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
              <h3 className="modal-title">Edit User</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email<span className="required">*</span></label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-input" value={editForm.role_id || ''} onChange={e => setEditForm({ ...editForm, role_id: e.target.value || undefined })}>
                  <option value="">Select role</option>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as UserStatus })}>
                  {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}