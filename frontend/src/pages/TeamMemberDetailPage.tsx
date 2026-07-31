import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate, TeamRole } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TeamMemberUpdate>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await get_team_member(id);
        setItem(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      email: item.email,
      role: item.role,
      proficiency_score: item.proficiency_score,
      training_hours_completed: item.training_hours_completed,
      is_active: item.is_active
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_team_member(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Team member updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getRolePillClass = (role: TeamRole) => {
    const map: Record<TeamRole, string> = {
      lead: 'pill-purple', senior_developer: 'pill-blue', mid_developer: 'pill-teal', qa_engineer: 'pill-green', devops: 'pill-orange'
    };
    return map[role];
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!item) return <div className="empty-state">Team member not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="page-title">{item.name}</h1>
          <span className={`pill ${getRolePillClass(item.role)}`}>{item.role.replace('_', ' ')}</span>
          {item.is_active ? <span className="pill pill-green" style={{ marginLeft: '0.5rem' }}>Active</span> : <span className="pill pill-gray" style={{ marginLeft: '0.5rem' }}>Inactive</span>}
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{item.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Role</div>
            <div className="detail-value">{item.role.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Proficiency Score</div>
            <div className="detail-value">{item.proficiency_score.toFixed(1)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Training Hours</div>
            <div className="detail-value">{item.training_hours_completed}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned Components</div>
            <div className="detail-value">{item.assigned_components_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{item.is_active ? 'Active' : 'Inactive'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(item.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(item.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as TeamRole }))}>
                  {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Proficiency Score (1-10)</label>
                <input className="form-input" type="number" min={1} max={10} step={0.1} value={form.proficiency_score ?? ''} onChange={e => setForm(f => ({ ...f, proficiency_score: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Training Hours Completed</label>
                <input className="form-input" type="number" min={0} value={form.training_hours_completed ?? ''} onChange={e => setForm(f => ({ ...f, training_hours_completed: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}