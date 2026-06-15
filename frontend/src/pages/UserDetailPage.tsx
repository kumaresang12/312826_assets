import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user, get_tasks, update_user } from '../api-client';
import type { UserResponse, UserUpdateRequest, TaskResponse, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UserUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [u, t] = await Promise.all([get_user(id), get_tasks({ assignee_id: id, page_size: 50 })]);
        setUser(u);
        setTasks(t.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!user) return;
    setEditForm({ email: user.email, full_name: user.full_name, avatar_url: user.avatar_url, role: user.role, is_active: user.is_active });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_user(id, editForm);
      setUser(updated);
      setShowEditModal(false);
      setToast('User updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.title}</span> },
    { key: 'priority', header: 'Priority', render: (_, row) => <span className={`pill priority-${row.priority}`}>{row.priority}</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill status-${row.status}`}>{row.status.replace('_', ' ')}</span> },
    { key: 'due_date', header: 'Due Date', render: (_, row) => row.due_date ? new Date(row.due_date).toLocaleDateString() : '-' },
  ];
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!user) return <div className="empty-state"><div className="empty-state-title">User not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className="avatar" style={{ width: 64, height: 64, fontSize: '1.5rem' }}>
              {user.avatar_url ? <img src={user.avatar_url} alt="" /> : user.full_name?.charAt(0) || '?'}
            </div>
            <div>
              <h1 className="page-title">{user.full_name}</h1>
              <p className="page-subtitle">{user.email}</p>
            </div>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit User</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24 }}>
        <div className="card">
          <h3 style={{ marginBottom: 20, fontWeight: 600 }}>Profile</h3>
          <div className="detail-section">
            <div className="detail-label">Role</div>
            <span className={`pill role-${user.role}`}>{user.role}</span>
          </div>
          <div className="detail-section">
            <div className="detail-label">Status</div>
            <span className={`badge ${user.is_active ? 'active' : 'inactive'}`}>{user.is_active ? 'Active' : 'Inactive'}</span>
          </div>
          <div className="detail-section">
            <div className="detail-label">Assigned Tasks</div>
            <div className="detail-value">{user.task_count}</div>
          </div>
          <div className="detail-section">
            <div className="detail-label">Member Since</div>
            <div className="detail-value">{new Date(user.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 20, fontWeight: 600 }}>Assigned Tasks ({tasks.length})</h3>
          <DataTable<TaskResponse> data={tasks} columns={taskColumns} keyField="id" onRowClick={row => navigate(`/tasks/${row.id}`)} />
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit User</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="url" className="form-input" value={editForm.avatar_url || ''} onChange={e => setEditForm(f => ({ ...f, avatar_url: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as Role }))}>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ alignSelf: 'flex-end' }}>
                  <label className="checkbox-wrapper">
                    <input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} />
                    <span>Active</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}