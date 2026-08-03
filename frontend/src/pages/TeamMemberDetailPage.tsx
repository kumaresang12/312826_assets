import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate, TeamMemberRole } from '../types';
import { TEAM_MEMBER_ROLE_OPTIONS } from '../types';
const TeamMemberDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TeamMemberUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_team_member(id);
        setMember(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatRole = (role: TeamMemberRole) => role.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const openEdit = () => {
    if (!member) return;
    setForm({ name: member.name, email: member.email, role: member.role, allocation_percentage: member.allocation_percentage, skills: member.skills, avatar_url: member.avatar_url });
    setModalOpen(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_team_member(id, form);
      setMember(updated);
      setModalOpen(false);
      showToast('Team member updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(id);
      navigate('/team');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading team member...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!member) return <div className="error-message">Team member not found</div>;
  return (
    <div className="detail-page">
      <button className="btn btn-secondary" onClick={() => navigate('/team')} style={{ marginBottom: '1rem' }}>← Back to Team</button>
      <div className="detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{member.name}</h1>
            <span className="pill pill-blue" style={{ marginTop: '0.5rem' }}>{formatRole(member.role)}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><label>Email</label><span>{member.email}</span></div>
          <div className="detail-item"><label>Allocation</label><span>{member.allocation_percentage}%</span></div>
          <div className="detail-item"><label>Assigned Components</label><span>{member.assigned_components_count}</span></div>
          <div className="detail-item"><label>Created</label><span>{new Date(member.created_at).toLocaleString()}</span></div>
          <div className="detail-item"><label>Updated</label><span>{new Date(member.updated_at).toLocaleString()}</span></div>
        </div>
        {member.skills && (
          <div style={{ marginTop: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 500, color: 'var(--gray-500)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Skills</label>
            <p style={{ color: 'var(--gray-700)' }}>{member.skills}</p>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Role</label>
                  <select className="form-select" value={form.role || 'mid_engineer'} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberRole })}>
                    {TEAM_MEMBER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{formatRole(r)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Allocation (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.allocation_percentage ?? 100} onChange={(e) => setForm({ ...form, allocation_percentage: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label>Skills</label>
                <textarea className="form-textarea" value={form.skills || ''} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Avatar URL</label>
                <input type="text" className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default TeamMemberDetailPage;