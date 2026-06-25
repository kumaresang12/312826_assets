import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, update_user } from '../api-client';
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types';
import type { UserResponse, UserUpdateRequest, Role, Status } from '../types';
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_user(id);
        setUser(data);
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
  const openEdit = () => {
    if (!user) return;
    setEditForm({ name: user.name, role: user.role, status: user.status, department: user.department, phone: user.phone });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      const updated = await update_user(user.id, editForm);
      setUser(updated);
      setToast('User updated successfully');
      setShowEdit(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const getRolePill = (role: Role) => {
    const colors: Record<Role, string> = { admin: 'pill-purple', manager: 'pill-blue', user: 'pill-gray', viewer: 'pill-yellow' };
    return <span className={`pill ${colors[role]}`}>{role}</span>;
  };
  const getStatusPill = (status: Status) => {
    const colors: Record<Status, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!user) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">User Details</h1>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{user.name}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{user.email}</div></div>
          <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value">{getRolePill(user.role)}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(user.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{user.department || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{user.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Last Login</div><div className="detail-value">{formatDate(user.last_login_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(user.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(user.updated_at)}</div></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={user.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as Status }))}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input type="text" className="form-input" value={editForm.department || ''} onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}