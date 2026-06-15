import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team, list_team_members, add_team_member, remove_team_member, update_team, list_users } from '../api-client';
import type { Team, TeamMember, User, TeamUpdate } from '../types';
export default function MembersPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [editForm, setEditForm] = useState<TeamUpdate>({});
  const loadData = async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      const [teamRes, membersRes, usersRes] = await Promise.all([
        get_team(teamId),
        list_team_members(teamId),
        list_users({ page_size: 100 })
      ]);
      setTeam(teamRes);
      setMembers(membersRes.items);
      setUsers(usersRes.items);
      setEditForm({ name: teamRes.name, description: teamRes.description, lead_id: teamRes.lead_id });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [teamId]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleAddMember = async () => {
    if (!teamId || !selectedUserId) return;
    try {
      await add_team_member(teamId, { user_id: selectedUserId });
      setShowAddModal(false);
      setSelectedUserId('');
      setToast({ message: 'Member added', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleRemoveMember = async (userId: string) => {
    if (!teamId || !window.confirm('Remove this member?')) return;
    try {
      await remove_team_member(teamId, userId);
      setToast({ message: 'Member removed', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleUpdateTeam = async () => {
    if (!teamId) return;
    try {
      await update_team(teamId, editForm);
      setShowEditModal(false);
      setToast({ message: 'Team updated', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const memberIds = new Set(members.map(m => m.user_id));
  const availableUsers = users.filter(u => !memberIds.has(u.id));
  if (loading) {
    return <div className="skeleton" style={{ height: 200, borderRadius: 'var(--radius-lg)' }} />;
  }
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title-group">
          <div className="detail-back" onClick={() => navigate('/teams')}>← Back to Teams</div>
          <h1 className="detail-title">{team?.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit Team</button>
          <button className="btn btn-primary" onClick={() => navigate(`/worklist/team/${teamId}`)}>View Worklist</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <div className="section">
            <div className="section-header">
              <span className="section-title">👥 Team Members ({members.length})</span>
              <button className="btn btn-sm btn-primary" onClick={() => setShowAddModal(true)}>+ Add Member</button>
            </div>
            <div className="section-content">
              {members.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-title">No members yet</div>
                  <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>Add First Member</button>
                </div>
              ) : (
                <div className="user-list">
                  {members.map(m => (
                    <div key={m.id} className="user-item">
                      <div className="user-info">
                        <div className="avatar">{m.user?.full_name?.charAt(0) || '?'}</div>
                        <div>
                          <div className="user-name">{m.user?.full_name}</div>
                          <div className="user-email">{m.user?.email}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {m.user_id === team?.lead_id && <span className="pill pill-team_lead">Lead</span>}
                        <span className={`pill pill-${m.user?.role}`}>{m.user?.role?.replace('_', ' ')}</span>
                        <button className="remove-btn" onClick={() => handleRemoveMember(m.user_id)}>×</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="detail-sidebar">
          <div className="section">
            <div className="section-header">
              <span className="section-title">ℹ️ Team Info</span>
            </div>
            <div className="section-content">
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Lead</span>
                  <span className="info-value">{team?.lead?.full_name || 'Not assigned'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Members</span>
                  <span className="info-value">{team?.member_count}</span>
                </div>
                <div className="info-item" style={{ gridColumn: '1 / -1' }}>
                  <span className="info-label">Description</span>
                  <span className="info-value">{team?.description || 'No description'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Created</span>
                  <span className="info-value">{team?.created_at ? new Date(team.created_at).toLocaleDateString() : '-'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Team Member</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select User</label>
                <select className="form-input" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}>
                  <option value="">Select user...</option>
                  {availableUsers.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddMember} disabled={!selectedUserId}>Add</button>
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
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lead</label>
                <select className="form-input" value={editForm.lead_id || ''} onChange={e => setEditForm({ ...editForm, lead_id: e.target.value || null })}>
                  <option value="">Select lead...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateTeam}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}