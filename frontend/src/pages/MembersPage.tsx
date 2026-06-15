import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team, list_team_members, add_team_member, remove_team_member, list_users } from '../api-client';
import type { TeamResponse, TeamMemberResponse, UserResponse } from '../types';
export default function MembersPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const [team, setTeam] = useState<TeamResponse | null>(null);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      const [teamData, membersData, usersData] = await Promise.all([
        get_team(teamId),
        list_team_members(teamId),
        list_users({ page_size: 100 })
      ]);
      setTeam(teamData);
      setMembers(membersData.items);
      setUsers(usersData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [teamId]);
  const handleAddMember = async () => {
    if (!teamId || !selectedUser) return;
    try {
      await add_team_member(teamId, { user_id: selectedUser });
      setShowModal(false);
      setSelectedUser('');
      setToast('Member added');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveMember = async (userId: string, name: string) => {
    if (!teamId) return;
    if (!window.confirm(`Remove ${name} from team?`)) return;
    try {
      await remove_team_member(teamId, userId);
      setToast('Member removed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const availableUsers = users.filter(u => !members.some(m => m.user_id === u.id));
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title-section">
          <div className="detail-breadcrumb">
            <a onClick={() => navigate('/teams')}>Teams</a>
            <span>/</span>
            <span>{team?.name}</span>
          </div>
          <h1 className="detail-title">{team?.name}</h1>
          {team?.description && <p className="page-subtitle">{team.description}</p>}
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/teams')}>← Back</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/worklist/team/${teamId}`)}>View Worklist</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Member</button>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Team Members ({members.length})</h3>
        </div>
        <div className="card-body">
          {members.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <div className="empty-title">No members</div>
              <div className="empty-text">Add members to this team</div>
            </div>
          ) : (
            <div className="user-list">
              {members.map(m => (
                <div key={m.id} className="user-item">
                  <div className="user-info">
                    <div className="avatar">{m.user_name.charAt(0)}</div>
                    <div>
                      <div className="user-name">{m.user_name}</div>
                      <div className="user-email">{m.user_email}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className={`pill pill-${m.user_role}`}>{m.user_role.replace('_', ' ')}</span>
                    <button className="action-btn danger" onClick={() => handleRemoveMember(m.user_id, m.user_name)}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Member</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select User</label>
                <select className="input form-input" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
                  <option value="">Choose a user...</option>
                  {availableUsers.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddMember} disabled={!selectedUser}>Add</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}