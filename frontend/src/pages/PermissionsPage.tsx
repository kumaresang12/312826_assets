import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_role, update_role, list_permissions } from '../api-client';
import type { RoleDetailResponse, PermissionResponse, UpdateRoleRequest } from '../types';
export default function RoleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [role, setRole] = useState<RoleDetailResponse | null>(null);
  const [allPermissions, setAllPermissions] = useState<PermissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UpdateRoleRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  useEffect(() => {
    if (id) {
      loadRole();
      loadPermissions();
    }
  }, [id]);
  const loadRole = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_role(id);
      setRole(data);
      setEditForm({ name: data.name, description: data.description, is_active: data.is_active, permission_ids: data.permissions.map(p => p.id) });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  const loadPermissions = async () => {
    try {
      const data = await list_permissions({ page_size: 100 });
      setAllPermissions(data.items);
    } catch (err) {
      console.error(err);
    }
  };
  const handleEditSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_role(id, editForm);
      await loadRole();
      setShowEditModal(false);
      setToast({ type: 'success', message: 'Role updated!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const togglePermission = (permId: string) => {
    setEditForm(prev => ({
      ...prev,
      permission_ids: (prev.permission_ids || []).includes(permId) ? (prev.permission_ids || []).filter(p => p !== permId) : [...(prev.permission_ids || []), permId]
    }));
  };
  if (loading) {
    return <div className="card"><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /></div>;
  }
  if (!role) {
    return <div className="card"><p>Role not found</p></div>;
  }
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>}
      <button className="back-btn" onClick={() => navigate('/roles')}>← Back to Roles</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">{role.name}</h1>
          <p className="page-subtitle">{role.description || 'No description'}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit Role</button>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Role Details</h2>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Role ID</div>
            <div className="detail-value" style={{ fontSize: '12px', fontFamily: 'monospace' }}>{role.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Name</div>
            <div className="detail-value">{role.name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{role.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill ${role.is_active ? 'pill-success' : 'pill-gray'}`}>
                {role.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Users Assigned</div>
            <div className="detail-value">{role.user_count ?? 0}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(role.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(role.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Permissions ({role.permissions.length})</h2>
        </div>
        {role.permissions.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {role.permissions.map(p => (
              <div key={p.id} style={{ background: 'var(--bg-tertiary)', padding: '12px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontWeight: '500', marginBottom: '4px' }}>{p.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{p.resource} • {p.action}</div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>No permissions assigned</p>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Role</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Permissions</label>
                <div className="permissions-grid">
                  {allPermissions.map(p => (
                    <label key={p.id} className="permission-item">
                      <input type="checkbox" checked={(editForm.permission_ids || []).includes(p.id)} onChange={() => togglePermission(p.id)} />
                      {p.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} />
                  Active
                </label>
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