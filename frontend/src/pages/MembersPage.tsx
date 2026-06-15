import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team, list_team_members, add_team_member, remove_team_member, update_team, list_users } from '../api-client';
import type { TeamResponse, TeamMemberResponse, UserResponse, TeamUpdateRequest } from '../types';

export default function MembersPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [team, setTeam] = useState<TeamResponse | null>(null);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [form, setForm] = useState<TeamUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadTeam();
      loadMembers();
      loadUsers();
    }
  }, [id]);

  const loadTeam = async () => {
    try {
      const data = await get_team(id!);
      setTeam(data);
      setForm({ name: data.name, description: data.description, lead_id: data.lead_id });
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadMembers = async () => {
    try {
      const res = await list_team_members(id!);
      setMembers(res.items);
    } catch (e) { console.error(e); }
  };

  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) { console.error(e); }
  };

  const handleAddMember = async () => {
    if (!selectedUserId) return;
    setSaving(true);
    try {
      await add_team_member(id!, { user_id: selectedUserId });
      setToast('Member added');
      setShowAddModal(false);
      loadMembers();
      loadTeam();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await remove_team_member(id!, userId);
      setToast('Member removed');
      loadMembers();
      loadTeam();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdateTeam = async () => {
    setSaving(true);
    try {
      await update_team(id!, form);
      setToast('Team updated');
      setShowEditModal(false);
      loadTeam();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="loading-spinner" />;
  if (!team) return <div className="card"><div className="card-body">Team not found</div></div>;

  const availableUsers = users.filter(u => !members.some(m => m.user_id === u.id));

  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-section">
          <div className="detail-breadcrumb">
            <span style={{ cursor: 'pointer' }} onClick={() => navigate('/teams')}>Teams</span> / {team.name}
          </div>
          <h1 className="detail-title">{team.name}</h1>
          <div className="detail-meta">
            <div className="detail-meta-item">👤 Lead: {team.lead?.full_name}</div>
            <div className="detail-meta-item">👥 {team.member_count} members</div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit</button>
        </div>
      </div>
      {team.description && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="card-body">
            <p style={{ color: 'var(--text-secondary)' }}>{team.description}</p>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Team Members</h3>
          <button className="btn btn-primary btn-sm" onClick={() => { setSelectedUserId(''); setShowAddModal(true); }}>+ Add Member</button>
        </div>
        <div className="card-body">
          {members.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <h3 className="empty-title">No members yet</h3>
              <p className="empty-text">Add team members to get started.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {members.map(m => (
                <div key={m.id} className="watcher-item">
                  <div className="avatar">{m.user?.first_name?.[0]}{m.user?.last_name?.[0]}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>{m.user?.full_name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{m.user?.email}</div>
                  </div>
                  <span className={`pill pill-${m.user?.role}`}>{m.user?.role?.replace('_', ' ')}</span>
                  <button className="btn btn-ghost btn-icon" onClick={() => handleRemoveMember(m.user_id)}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Member</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">User <span className="required">*</span></label>
                <select className="form-input" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}>
                  <option value="">Select User</option>
                  {availableUsers.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddMember} disabled={saving || !selectedUserId}>{saving ? 'Adding...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Team</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lead <span className="required">*</span></label>
                <select className="form-input" value={form.lead_id || ''} onChange={e => setForm({ ...form, lead_id: e.target.value })}>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateTeam} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast toast-success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}