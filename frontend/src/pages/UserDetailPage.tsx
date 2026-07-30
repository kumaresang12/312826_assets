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
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<UserUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_user(id);
        setUser(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!user) return;
    setForm({ full_name: user.full_name, role: user.role, status: user.status });
    setModalOpen(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_user(id, form);
      setUser(updated);
      setModalOpen(false);
      setToast('User updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ padding: 20, color: 'var(--danger)' }}>Error: {error}</div>;
  if (!user) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 8 }}>← Back</button>
          <h2 className="page-title">{user.full_name}</h2>
          <div style={{ color: 'var(--text-muted)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className={`pill ${user.role === 'admin' ? 'pill-purple' : 'pill-blue'}`}>{user.role}</span>
            <span className={`pill ${user.status === 'active' ? 'pill-green' : 'pill-gray'}`}>{user.status}</span>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit User</button>
      </div>
      <div className="detail-grid">
        <div className="card detail-section">
          <h4 className="detail-section-title">User Information</h4>
          <div className="detail-row"><span className="detail-label">Full Name</span><span className="detail-value">{user.full_name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{user.email}</span></div>
          <div className="detail-row"><span className="detail-label">Role</span><span className="detail-value"><span className={`pill ${user.role === 'admin' ? 'pill-purple' : 'pill-blue'}`}>{user.role}</span></span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${user.status === 'active' ? 'pill-green' : 'pill-gray'}`}>{user.status}</span></span></div>
        </div>
        <div className="card detail-section">
          <h4 className="detail-section-title">Activity</h4>
          <div className="detail-row"><span className="detail-label">Last Login</span><span className="detail-value">{user.last_login_at ? new Date(user.last_login_at).toLocaleString() : 'Never'}</span></div>
          <div className="detail-row"><span className="detail-label">Created At</span><span className="detail-value">{new Date(user.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated At</span><span className="detail-value">{new Date(user.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Email</label>
                  <input className="form-input" value={user.email} disabled style={{ background: '#f3f4f6' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Full Name <span className="required">*</span></label>
                  <input className="form-input" value={form.full_name || ''} onChange={e => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-select" value={form.role || ''} onChange={e => setForm({ ...form, role: e.target.value as UserUpdateRequest['role'] })}>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as UserUpdateRequest['status'] })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}