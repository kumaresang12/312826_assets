import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, update_user, delete_user } from '../api-client';
import type { UserResponse, UserUpdateRequest } from '../types';
import { STATUS_OPTIONS, ROLE_OPTIONS } from '../types';
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadUser = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_user(id);
      setUser(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadUser();
  }, [id]);
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_user(id, editForm);
      showToast('User updated successfully', 'success');
      setShowEditModal(false);
      loadUser();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !user) return;
    if (!window.confirm(`Are you sure you want to delete ${user.full_name}?`)) return;
    try {
      await delete_user(id);
      showToast('User deleted successfully', 'success');
      navigate('/users');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = () => {
    if (!user) return;
    setEditForm({ first_name: user.first_name, last_name: user.last_name, role: user.role, status: user.status, department: user.department || '', phone: user.phone || '', avatar_url: user.avatar_url || '' });
    setShowEditModal(true);
  };
  const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  const formatDate = (date: string | null) => date ? new Date(date).toLocaleString() : 'Never';
  if (loading) {
    return <div className="loading"><div className="spinner" />Loading user...</div>;
  }
  if (error || !user) {
    return <div className="empty-state"><p>Error: {error || 'User not found'}</p></div>;
  }
  return (
    <div className="detail-page">
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate('/users')}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back
        </button>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="detail-header">
          <div className="avatar detail-avatar">
            {user.avatar_url ? <img src={user.avatar_url} alt={user.full_name} /> : getInitials(user.full_name)}
          </div>
          <div className="detail-info">
            <h1>{user.full_name}</h1>
            <p>{user.email}</p>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <span className={`pill pill-${user.role}`}>{user.role}</span>
              <span className={`pill pill-${user.status}`}>{user.status}</span>
            </div>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <label>First Name</label>
            <p>{user.first_name}</p>
          </div>
          <div className="detail-item">
            <label>Last Name</label>
            <p>{user.last_name}</p>
          </div>
          <div className="detail-item">
            <label>Email</label>
            <p>{user.email}</p>
          </div>
          <div className="detail-item">
            <label>Phone</label>
            <p>{user.phone || '-'}</p>
          </div>
          <div className="detail-item">
            <label>Department</label>
            <p>{user.department || '-'}</p>
          </div>
          <div className="detail-item">
            <label>Role</label>
            <p>{user.role}</p>
          </div>
          <div className="detail-item">
            <label>Status</label>
            <p>{user.status}</p>
          </div>
          <div className="detail-item">
            <label>Last Login</label>
            <p>{formatDate(user.last_login)}</p>
          </div>
          <div className="detail-item">
            <label>Created At</label>
            <p>{formatDate(user.created_at)}</p>
          </div>
          <div className="detail-item">
            <label>Updated At</label>
            <p>{formatDate(user.updated_at)}</p>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditModal}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            Delete
          </button>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={user.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UserUpdateRequest['role'] })}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UserUpdateRequest['status'] })}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input type="text" className="form-input" value={editForm.department || ''} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="text" className="form-input" value={editForm.avatar_url || ''} onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}