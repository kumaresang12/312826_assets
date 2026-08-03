import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate, TeamRole, Availability, Proficiency } from '../types';
import { TEAM_ROLE_OPTIONS, AVAILABILITY_OPTIONS, PROFICIENCY_OPTIONS } from '../types';

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TeamMemberUpdate>({});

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

  const openEditModal = () => {
    if (!member) return;
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      availability: member.availability,
      skills: member.skills,
      react_proficiency: member.react_proficiency,
      training_completed: member.training_completed,
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_team_member(id, form);
      setMember(updated);
      setShowModal(false);
      setToast('Team member updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!member) return null;

  const getAvailabilityPill = (a: Availability) => {
    const colors: Record<Availability, string> = { available: 'pill-green', partially_available: 'pill-yellow', unavailable: 'pill-red' };
    return <span className={`pill ${colors[a]}`}>{a.replace('_', ' ')}</span>;
  };

  const getProficiencyPill = (p: Proficiency) => {
    const colors: Record<Proficiency, string> = { beginner: 'pill-gray', intermediate: 'pill-blue', advanced: 'pill-purple', expert: 'pill-green' };
    return <span className={`pill ${colors[p]}`}>{p}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{member.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{member.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Role</div>
            <div className="detail-value">{member.role.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Availability</div>
            <div className="detail-value">{getAvailabilityPill(member.availability)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Proficiency</div>
            <div className="detail-value">{getProficiencyPill(member.react_proficiency)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Training Completed</div>
            <div className="detail-value">{member.training_completed ? <span className="check-icon">✓ Yes</span> : <span className="x-icon">✗ No</span>}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned Modules</div>
            <div className="detail-value">{member.assigned_modules_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(member.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(member.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
        {member.skills && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Skills</div>
            <div className="detail-value">{member.skills}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role || ''} onChange={(e) => setForm({ ...form, role: e.target.value as TeamRole })}>
                  {TEAM_ROLE_OPTIONS.map((r) => (<option key={r} value={r}>{r.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Availability</label>
                <select className="form-select" value={form.availability || ''} onChange={(e) => setForm({ ...form, availability: e.target.value as Availability })}>
                  {AVAILABILITY_OPTIONS.map((a) => (<option key={a} value={a}>{a.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <input className="form-input" value={form.skills || ''} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Proficiency</label>
                <select className="form-select" value={form.react_proficiency || ''} onChange={(e) => setForm({ ...form, react_proficiency: e.target.value as Proficiency })}>
                  {PROFICIENCY_OPTIONS.map((p) => (<option key={p} value={p}>{p}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.training_completed || false} onChange={(e) => setForm({ ...form, training_completed: e.target.checked })} />
                  <span>Training Completed</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}