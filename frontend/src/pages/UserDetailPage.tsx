import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, update_user } from '../api-client';
import type { User, UserUpdate, UserRole, UserStatus } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<UserUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_user(id);
        setUser(data);
        setEditForm({ full_name: data.full_name, role: data.role, status: data.status, avatar_url: data.avatar_url });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_user(id, editForm);
      setUser(updated);
      setShowEdit(false);
      setToast('User updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getRolePill = (role: UserRole) => {
    const classes: Record<UserRole, string> = { admin: 'pill-purple', user: 'pill-blue', viewer: 'pill-gray' };
    return <span className={`pill ${classes[role]}`}>{role}</span>;
  };
  const getStatusPill = (status: UserStatus) => {
    const classes: Record<UserStatus, string> = { active: 'pill-green', inactive: 'pill-red', pending: 'pill-yellow' };
    return <span className={`pill ${classes[status]}`}>{status}</span>;
  };
  if (loading) return <div className="loading">Loading user...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!user) return <div className="error">User not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '1rem' }}>{user.full_name}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{user.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Full Name</div>
              <div className="detail-value">{user.full_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Role</div>
              <div className="detail-value">{getRolePill(user.role)}</div>
            </div>
          </div>
          <div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(user.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Avatar URL</div>
              <div className="detail-value">{user.avatar_url || '—'}</div>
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
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="icon-btn" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserRole })}>
                  {USER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UserStatus })}>
                  {USER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={editForm.avatar_url || ''} onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}