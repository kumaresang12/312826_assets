import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, update_user, delete_user, reset_user_password } from '../api-client';
import type { UserResponse, UserUpdateRequest, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [resetPassword, setResetPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_user(id);
        setUser(data);
        setEditForm({ email: data.email, role: data.role, first_name: data.first_name, last_name: data.last_name, is_active: data.is_active });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const cleanForm = { ...editForm };
      if (!cleanForm.first_name) cleanForm.first_name = null;
      if (!cleanForm.last_name) cleanForm.last_name = null;
      const updated = await update_user(id, cleanForm);
      setUser(updated);
      setShowEditModal(false);
      setToast({ type: 'success', message: 'User updated successfully' });
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setSaving(false);
    }
  };
  const handleResetPassword = async () => {
    if (!id || resetPassword.length < 8) return;
    setSaving(true);
    try {
      await reset_user_password(id, { new_password: resetPassword });
      setShowResetModal(false);
      setResetPassword('');
      setToast({ type: 'success', message: 'Password reset successfully' });
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setSaving(false);
    }
  };
  const handleDeactivate = async () => {
    if (!id || !window.confirm('Are you sure you want to deactivate this user?')) return;
    try {
      await delete_user(id);
      navigate('/users');
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
      setTimeout(() => setToast(null), 5000);
    }
  };
  if (loading) return <><div className="topbar"><h1 className="page-title">User Details</h1></div><div className="content-area"><div className="card"><span className="loading-spinner"></span> Loading...</div></div></>;
  if (error) return <><div className="topbar"><h1 className="page-title">User Details</h1></div><div className="content-area"><div className="card" style={{ color: 'var(--color-danger)' }}>Error: {error}</div></div></>;
  if (!user) return null;
  return (
    <>
      <div className="topbar">
        <h1 className="page-title">User Details</h1>
        <div className="action-buttons">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-outline" onClick={() => setShowResetModal(true)}>Reset Password</button>
          <button className="btn btn-danger" onClick={handleDeactivate}>Deactivate</button>
        </div>
      </div>
      <div className="content-area">
        <div className="card">
          <div className="detail-grid">
            <div className="detail-section">
              <h4 className="detail-section-title">Account Information</h4>
              <div className="detail-row"><span className="detail-label">Username</span><span className="detail-value">{user.username}</span></div>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{user.email}</span></div>
              <div className="detail-row"><span className="detail-label">Role</span><span className="detail-value"><span className={`pill ${user.role === 'admin' ? 'pill-purple' : 'pill-green'}`}>{user.role === 'admin' ? 'Admin' : 'Registration Staff'}</span></span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${user.is_active ? 'pill-green' : 'pill-red'}`}>{user.is_active ? 'Active' : 'Inactive'}</span></span></div>
            </div>
            <div className="detail-section">
              <h4 className="detail-section-title">Personal Information</h4>
              <div className="detail-row"><span className="detail-label">First Name</span><span className="detail-value">{user.first_name || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Last Name</span><span className="detail-value">{user.last_name || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Requires Password Change</span><span className="detail-value">{user.requires_password_change ? 'Yes' : 'No'}</span></div>
              <div className="detail-row"><span className="detail-label">Last Login</span><span className="detail-value">{user.last_login_at ? new Date(user.last_login_at).toLocaleString() : 'Never'}</span></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(user.created_at).toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(user.updated_at).toLocaleString()}</span></div>
            </div>
          </div>
        </div>
        {showEditModal && (
          <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Edit User</h3>
                <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-input" value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}>
                    {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r === 'admin' ? 'Admin' : 'Registration Staff'}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={editForm.is_active || false} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                  {saving ? <><span className="loading-spinner"></span> Saving...</> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}
        {showResetModal && (
          <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Reset Password</h3>
                <button className="modal-close" onClick={() => setShowResetModal(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">New Password <span className="required">*</span></label>
                  <input type="password" className="form-input" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="Min 8 characters" />
                  {resetPassword && resetPassword.length < 8 && <div className="form-error">Password must be at least 8 characters</div>}
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowResetModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleResetPassword} disabled={saving || resetPassword.length < 8}>
                  {saving ? <><span className="loading-spinner"></span> Resetting...</> : 'Reset Password'}
                </button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    </>
  );
}