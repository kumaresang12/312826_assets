import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberUpdate } from '../types';
import { ROLE_OPTIONS, PROFICIENCY_OPTIONS } from '../types';

const roleColors: Record<string, string> = { developer: 'pill-blue', tech_lead: 'pill-purple', qa_engineer: 'pill-teal', devops_engineer: 'pill-indigo' };
const proficiencyColors: Record<string, string> = { angular_only: 'pill-orange', learning_react: 'pill-yellow', react_proficient: 'pill-green', react_expert: 'pill-green' };

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TeamMemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TeamMemberUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadItem = async () => {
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

  useEffect(() => {
    loadItem();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleEdit = () => {
    if (!item) return;
    setForm({ name: item.name, email: item.email, role: item.role, proficiency: item.proficiency, training_hours: item.training_hours });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_team_member(id, form);
      setToast('Team member updated');
      setModalOpen(false);
      loadItem();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!item) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{item.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{item.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Role</div>
            <div className="detail-value"><span className={`pill ${roleColors[item.role]}`}>{item.role.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Proficiency</div>
            <div className="detail-value"><span className={`pill ${proficiencyColors[item.proficiency]}`}>{item.proficiency.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Training Hours</div>
            <div className="detail-value">{item.training_hours}h</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Components Assigned</div>
            <div className="detail-value">{item.components_assigned}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name || ''} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" required value={form.email || ''} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as TeamMemberUpdate['role'] }))}>
                    {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Proficiency <span className="required">*</span></label>
                  <select className="form-select" value={form.proficiency} onChange={(e) => setForm((f) => ({ ...f, proficiency: e.target.value as TeamMemberUpdate['proficiency'] }))}>
                    {PROFICIENCY_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Training Hours</label>
                  <input type="number" className="form-input" min="0" value={form.training_hours ?? ''} onChange={(e) => setForm((f) => ({ ...f, training_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}