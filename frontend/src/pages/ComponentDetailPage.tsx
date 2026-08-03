import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentUpdate, TeamMemberResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, WAVE_OPTIONS, CATEGORY_OPTIONS } from '../types';

const statusColors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', migrated: 'pill-green', decommissioned: 'pill-dark' };
const waveColors: Record<string, string> = { foundation: 'pill-blue', coexistence: 'pill-purple', acceleration: 'pill-orange', completion: 'pill-green' };

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);

  const loadItem = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_component(id);
      setItem(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch {}
  };

  useEffect(() => {
    loadItem();
    loadTeamMembers();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description || '',
      status: item.status,
      wave: item.wave,
      category: item.category,
      angular_path: item.angular_path || '',
      react_path: item.react_path || '',
      test_coverage: item.test_coverage,
      rollout_percentage: item.rollout_percentage,
      assigned_to_id: item.assigned_to_id,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_component(id, form);
      setToast('Component updated');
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
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusColors[item.status]}`}>{item.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value"><span className={`pill ${waveColors[item.wave]}`}>{item.wave}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Category</div>
            <div className="detail-value">{item.category.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">{item.test_coverage.toFixed(1)}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Rollout Percentage</div>
            <div className="detail-value">{item.rollout_percentage}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{item.assigned_to_name || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value">{item.angular_path || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value">{item.react_path || '—'}</div>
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
        {item.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description}</div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name || ''} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave <span className="required">*</span></label>
                  <select className="form-select" value={form.wave} onChange={(e) => setForm((f) => ({ ...f, wave: e.target.value as ComponentUpdate['wave'] }))}>
                    {WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category <span className="required">*</span></label>
                  <select className="form-select" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ComponentUpdate['category'] }))}>
                    {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" value={form.angular_path || ''} onChange={(e) => setForm((f) => ({ ...f, angular_path: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm((f) => ({ ...f, react_path: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.test_coverage ?? ''} onChange={(e) => setForm((f) => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout Percentage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.rollout_percentage ?? ''} onChange={(e) => setForm((f) => ({ ...f, rollout_percentage: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-select" value={form.assigned_to_id || ''} onChange={(e) => setForm((f) => ({ ...f, assigned_to_id: e.target.value || null }))}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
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