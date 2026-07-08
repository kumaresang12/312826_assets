import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  get_team_member, 
  update_team_member 
} from '../api-client';
import type { 
  TeamMemberResponse,
  UpdateTeamMemberRequest
} from '../types';
import { 
  TEAM_MEMBER_ROLE_OPTIONS,
  TeamMemberRole
} from '../types';

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState<UpdateTeamMemberRequest>({
    name: '',
    email: '',
    role: 'engineer',
    is_active: true,
    hourly_rate: null,
    skills: []
  });
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const memberData = await get_team_member(id);
      setMember(memberData);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setRunning(true);
    try {
      const updatedMember = await update_team_member(id, formData);
      setMember(updatedMember);
      setShowEditModal(false);
      setToast('Team member updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const openEditModal = () => {
    if (!member) return;
    setFormData({
      name: member.name,
      email: member.email,
      role: member.role,
      is_active: member.is_active,
      hourly_rate: member.hourly_rate,
      skills: member.skills || []
    });
    setShowEditModal(true);
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--color-danger)' }}>Team member not found</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button className="btn btn-secondary back-button" onClick={() => navigate('/team')}>
        ← Back to Team
      </button>

      <div className="page-header">
        <h1 className="page-title">{member.name}</h1>
        <button className="btn btn-primary" onClick={openEditModal}>
          Edit Member
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">Email</div>
          <div className="detail-value">{member.email}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Role</div>
          <div className="detail-value">
            <span className={`role-badge role-${member.role}`}>
              {member.role}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span style={{
              background: member.is_active ? 'var(--color-success)' : 'var(--color-gray)',
              color: 'var(--color-white)',
              padding: '0.25rem 0.5rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.75rem'
            }}>
              {member.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Hourly Rate</div>
          <div className="detail-value">{member.hourly_rate ? `$${member.hourly_rate.toFixed(2)}` : 'Not set'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Assigned Components</div>
          <div className="detail-value">{member.assigned_components_count}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Skills</div>
          <div className="detail-value">
            {member.skills && member.skills.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                {member.skills.map((skill, index) => (
                  <span
                    key={index}
                    style={{
                      background: 'var(--color-light-gray)',
                      padding: '0.25rem 0.5rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.75rem',
                      border: '1px solid var(--color-border)'
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : 'No skills listed'}
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(member.created_at).toLocaleDateString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Last Updated</div>
          <div className="detail-value">{new Date(member.updated_at).toLocaleDateString()}</div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as TeamMemberRole })}
                    required
                  >
                    {TEAM_MEMBER_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      id="is-active"
                      className="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    />
                    <label htmlFor="is-active" className="form-label">Active <span className="required">*</span></label>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Hourly Rate</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={formData.hourly_rate || ''}
                    onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (JSON array)</label>
                  <textarea
                    className="form-textarea"
                    placeholder='["React", "TypeScript", "Node.js"]'
                    value={JSON.stringify(formData.skills || [])}
                    onChange={(e) => {
                      try {
                        const skills = JSON.parse(e.target.value);
                        setFormData({ ...formData, skills: Array.isArray(skills) ? skills : [] });
                      } catch {
                        // Invalid JSON, keep current value
                      }
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={running}
                >
                  {running ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}