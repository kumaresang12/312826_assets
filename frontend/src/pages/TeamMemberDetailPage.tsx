import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_member, update_team_member } from '../api-client';
import type { TeamMember, TeamMemberUpdate, Role, CertificationStatus } from '../types';
import { ROLE_OPTIONS, CERTIFICATION_STATUS_OPTIONS } from '../types';

export default function TeamMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TeamMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TeamMemberUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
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
      name: item.name, email: item.email, role: item.role,
      certification_status: item.certification_status, skills: item.skills,
      availability_hours_per_week: item.availability_hours_per_week, is_active: item.is_active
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

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!item) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '24px' }}>{item.name}</h2>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{item.email}</div></div>
          <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value">{item.role.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Certification</div><div className="detail-value">{item.certification_status.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Availability</div><div className="detail-value">{item.availability_hours_per_week} hrs/week</div></div>
          <div className="detail-item"><div className="detail-label">Active</div><div className="detail-value">{item.is_active ? 'Yes' : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">Skills</div><div className="detail-value">{item.skills || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleDateString()}</div></div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Team Member</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role || ''} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Certification Status</label>
                <select className="form-select" value={form.certification_status || ''} onChange={e => setForm({ ...form, certification_status: e.target.value as CertificationStatus })}>
                  {CERTIFICATION_STATUS_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <input className="form-input" value={form.skills || ''} onChange={e => setForm({ ...form, skills: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Availability (hrs/week)</label>
                <input className="form-input" type="number" value={form.availability_hours_per_week ?? ''} onChange={e => setForm({ ...form, availability_hours_per_week: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Active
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