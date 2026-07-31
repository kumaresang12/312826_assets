import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate } from '../types';
import { TEAM_ROLE_OPTIONS, AVAILABILITY_OPTIONS, PROFICIENCY_OPTIONS } from '../types';

const roleColors: Record<string, string> = { react_developer: 'pill-blue', angular_developer: 'pill-orange', tech_lead: 'pill-purple', qa_engineer: 'pill-teal', consultant: 'pill-gray' };
const availColors: Record<string, string> = { available: 'pill-green', partially_allocated: 'pill-yellow', fully_allocated: 'pill-red' };
const profColors: Record<string, string> = { none: 'pill-gray', beginner: 'pill-yellow', intermediate: 'pill-blue', advanced: 'pill-teal', expert: 'pill-green' };

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_team_member(id);
      setMember(data);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [id]);

  const openEdit = () => {
    if (member) {
      setEditForm({
        name: member.name,
        email: member.email,
        role: member.role,
        fte_allocation: member.fte_allocation,
        availability: member.availability,
        react_proficiency: member.react_proficiency,
        training_hours_completed: member.training_hours_completed,
        notes: member.notes ?? undefined,
      });
      setShowEdit(true);
    }
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_team_member(id, editForm);
      setShowEdit(false);
      loadData();
      setToast('Team member updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      navigate('/team');
    } catch (e) { setToast((e as Error).message); }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error || !member) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error || 'Team member not found'}</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{member.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{member.email}</div></div>
            <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value"><span className={`pill ${roleColors[member.role]}`}>{member.role.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">FTE Allocation</div><div className="detail-value">{(member.fte_allocation * 100).toFixed(0)}%</div></div>
            <div className="detail-item"><div className="detail-label">Availability</div><div className="detail-value"><span className={`pill ${availColors[member.availability]}`}>{member.availability.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">React Proficiency</div><div className="detail-value"><span className={`pill ${profColors[member.react_proficiency]}`}>{member.react_proficiency}</span></div></div>
            <div className="detail-item"><div className="detail-label">Training Hours</div><div className="detail-value">{member.training_hours_completed}h</div></div>
            <div className="detail-item"><div className="detail-label">Assigned Modules</div><div className="detail-value">{member.assigned_modules_count}</div></div>
            <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{member.notes || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(member.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(member.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Team Member</span><button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Role</label><select className="form-input" value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as TeamMemberUpdate['role'] }))}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">FTE Allocation</label><input type="number" className="form-input" min={0} max={1} step={0.1} value={editForm.fte_allocation || 1} onChange={e => setEditForm(f => ({ ...f, fte_allocation: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Availability</label><select className="form-input" value={editForm.availability || ''} onChange={e => setEditForm(f => ({ ...f, availability: e.target.value as TeamMemberUpdate['availability'] }))}>{AVAILABILITY_OPTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">React Proficiency</label><select className="form-input" value={editForm.react_proficiency || ''} onChange={e => setEditForm(f => ({ ...f, react_proficiency: e.target.value as TeamMemberUpdate['react_proficiency'] }))}>{PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Training Hours</label><input type="number" className="form-input" min={0} value={editForm.training_hours_completed || 0} onChange={e => setEditForm(f => ({ ...f, training_hours_completed: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}