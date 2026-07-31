import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate } from '../types';
import { ROLE_OPTIONS } from '../types';

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TeamMemberUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_team_member(id);
      setItem(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      email: item.email,
      role: item.role,
      react_experience: item.react_experience,
      start_date: item.start_date,
      end_date: item.end_date,
      skills: item.skills
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      await update_team_member(id, form);
      setToast('Team member updated');
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setToast('Team member deleted');
      navigate('/team');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!item) return <div className="empty-state"><div className="empty-icon">❌</div>Team member not found</div>;

  const roleClass = (r: string) => {
    const map: Record<string, string> = { engineer: 'blue', contractor: 'purple', consultant: 'teal', lead: 'indigo' };
    return `pill pill-${map[r] || 'gray'}`;
  };

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/team')}>← Back to Team</a>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{item.email}</div></div>
            <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value"><span className={roleClass(item.role)}>{item.role}</span></div></div>
            <div className="detail-item"><div className="detail-label">React Experience</div><div className="detail-value">{item.react_experience ? <span className="badge badge-success">✓ Yes</span> : <span className="badge badge-gray">✗ No</span>}</div></div>
            <div className="detail-item"><div className="detail-label">Assigned Components</div><div className="detail-value">{item.assigned_components_count}</div></div>
            <div className="detail-item"><div className="detail-label">Completed Story Points</div><div className="detail-value">{item.completed_story_points}</div></div>
            <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{item.start_date || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">End Date</div><div className="detail-value">{item.end_date || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Skills</div><div className="detail-value">{item.skills || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Team Member</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role || ''} onChange={e => setForm(f => ({ ...f, role: e.target.value as TeamMemberUpdate['role'] }))}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.react_experience || false} onChange={e => setForm(f => ({ ...f, react_experience: e.target.checked }))} />
                  <span>Has React Experience</span>
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input className="form-input" type="date" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <textarea className="form-textarea" value={form.skills || ''} onChange={e => setForm(f => ({ ...f, skills: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}