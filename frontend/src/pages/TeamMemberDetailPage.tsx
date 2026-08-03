import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate } from '../types';
import { TEAM_ROLE_OPTIONS, SKILL_LEVEL_OPTIONS } from '../types';

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TeamMemberUpdate>({});

  const loadMember = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_team_member(id);
      setMember(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMember();
  }, [id]);

  const openEditModal = () => {
    if (!member) return;
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      skill_level: member.skill_level,
      allocation_percent: member.allocation_percent,
      pair_programming_hours_week: member.pair_programming_hours_week,
      training_completed: member.training_completed,
      notes: member.notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_team_member(id, form);
      setMember(updated);
      setShowModal(false);
      setToast('Team member updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!id || !member) return;
    if (!window.confirm(`Delete team member "${member.name}"?`)) return;
    try {
      await delete_team_member(id);
      navigate('/team');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getRolePillClass = (role: string) => {
    const map: Record<string, string> = {
      architect: 'pill-purple',
      senior_engineer: 'pill-blue',
      mid_engineer: 'pill-teal',
      junior_engineer: 'pill-gray',
      qa_engineer: 'pill-indigo',
    };
    return map[role] || 'pill-gray';
  };

  const getSkillPillClass = (skill: string) => {
    const map: Record<string, string> = {
      angular_only: 'pill-orange',
      learning_react: 'pill-yellow',
      react_proficient: 'pill-blue',
      react_expert: 'pill-green',
    };
    return map[skill] || 'pill-gray';
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (loading) return <div className="loading">Loading team member...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!member) return <div className="error-message">Team member not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{member.name}</h1>
          <span className={`pill ${getRolePillClass(member.role)}`}>{member.role.replace('_', ' ')}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{member.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Skill Level</div>
              <div className="detail-value">
                <span className={`pill ${getSkillPillClass(member.skill_level)}`}>{member.skill_level.replace('_', ' ')}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Allocation</div>
              <div className="detail-value">{member.allocation_percent}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Pair Programming</div>
              <div className="detail-value">{member.pair_programming_hours_week} hrs/week</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Training Completed</div>
              <div className="detail-value">
                {member.training_completed ? <span className="check-icon">✓ Yes</span> : <span className="x-icon">✗ No</span>}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(member.created_at).toLocaleDateString()}</div>
            </div>
          </div>
          {member.notes && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value">{member.notes}</div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Member</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberUpdate['role'] })}>
                    {TEAM_ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>{r.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skill Level</label>
                  <select className="form-select" value={form.skill_level} onChange={(e) => setForm({ ...form, skill_level: e.target.value as TeamMemberUpdate['skill_level'] })}>
                    {SKILL_LEVEL_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Allocation %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.allocation_percent || 0} onChange={(e) => setForm({ ...form, allocation_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.training_completed || false} onChange={(e) => setForm({ ...form, training_completed: e.target.checked })} />
                    Training Completed
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}