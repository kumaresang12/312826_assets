import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, update_user } from '../api-client';
import type { UserResponse, UserUpdateRequest } from '../types';
import { ROLE_OPTIONS, STATUS_OPTIONS } from '../types';
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { const u = await get_user(id); setUser(u); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!user) return;
    setEditForm({ name: user.name, role: user.role, status: user.status, department: user.department || '', phone: user.phone || '' });
    setEditModalOpen(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id) return;
    setSubmitting(true);
    try {
      const updated = await update_user(id, editForm);
      setUser(updated);
      setEditModalOpen(false);
      setToast({ msg: 'User updated', type: 'success' });
    } catch (err) { setToast({ msg: (err as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const formatDate = (iso: string | null) => iso ? new Date(iso).toLocaleString() : '-';
  if (loading) return <div className="spinner" />;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!user) return <div className="card">User not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Back
          </button>
          <h2 className="page-title">User Details</h2>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Edit
        </button>
      </div>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
          <div className="avatar" style={{ width: 64, height: 64, fontSize: 24 }}>
            {user.avatar_url ? <img src={user.avatar_url} alt="" /> : getInitials(user.name)}
          </div>
          <div>
            <h3 style={{ fontSize: 20, fontWeight: 600 }}>{user.name}</h3>
            <p style={{ color: 'var(--text-secondary)' }}>{user.email}</p>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value"><span className={`pill pill-${user.role}`}>{user.role}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${user.status}`}>{user.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{user.department || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{user.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Last Login</div><div className="detail-value">{formatDate(user.last_login_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(user.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(user.updated_at)}</div></div>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit User</h3><button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Role <span className="required">*</span></label><select className="form-select" value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as UserUpdateRequest['role'] }))} required>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status <span className="required">*</span></label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as UserUpdateRequest['status'] }))} required>{STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Department</label><input type="text" className="form-input" value={editForm.department || ''} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}