import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate } from '../types';
import { ROLE_OPTIONS, PROFICIENCY_OPTIONS } from '../types';
export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try { setMember(await get_team_member(id)); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!member) return;
    setEditForm({ name: member.name, email: member.email, role: member.role, proficiency_level: member.proficiency_level, training_hours_completed: member.training_hours_completed, notes: member.notes || '' });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try { setMember(await update_team_member(id, editForm)); setShowEdit(false); setToast('Member updated successfully'); } catch (e) { setToast((e as Error).message); }
  };
  const progressClass = (pct: number) => { if (pct >= 80) return 'progress-green'; if (pct >= 50) return 'progress-yellow'; return 'progress-red'; };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!member) return <div className="error">Member not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div><h1 className="detail-title">{member.name}</h1><p style={{ color: 'var(--text-muted)' }}>{member.email}</p></div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value"><span className={`pill pill-${member.role}`}>{member.role}</span></div></div>
          <div className="detail-item"><div className="detail-label">Proficiency</div><div className="detail-value"><span className={`pill pill-${member.proficiency_level}`}>{member.proficiency_level}</span></div></div>
          <div className="detail-item"><div className="detail-label">Training Hours</div><div className="detail-value">{member.training_hours_completed.toFixed(1)}h</div></div>
          <div className="detail-item">
            <div className="detail-label">Training Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: 120 }}><div className={`progress-fill ${progressClass(member.training_progress_percent)}`} style={{ width: `${Math.min(member.training_progress_percent, 100)}%` }} /></div>
              <span style={{ marginLeft: 8 }}>{member.training_progress_percent.toFixed(0)}%</span>
            </div>
          </div>
          <div className="detail-item"><div className="detail-label">Assigned Routes</div><div className="detail-value">{member.assigned_routes_count}</div></div>
          <div className="detail-item"><div className="detail-label">Joined</div><div className="detail-value">{new Date(member.created_at).toLocaleDateString()}</div></div>
          {member.notes && <div className="detail-item detail-full"><div className="detail-label">Notes</div><div className="detail-value">{member.notes}</div></div>}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Team Member</h2><button className="icon-btn" onClick={() => setShowEdit(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Role</label><select className="form-select" value={editForm.role || ''} onChange={e => setEditForm({ ...editForm, role: e.target.value as TeamMemberUpdate['role'] })}>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Proficiency Level</label><select className="form-select" value={editForm.proficiency_level || ''} onChange={e => setEditForm({ ...editForm, proficiency_level: e.target.value as TeamMemberUpdate['proficiency_level'] })}>{PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Training Hours Completed</label><input type="number" className="form-input" value={editForm.training_hours_completed || 0} onChange={e => setEditForm({ ...editForm, training_hours_completed: Number(e.target.value) })} min={0} step={0.5} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}