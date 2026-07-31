import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_feature, update_feature, list_phases } from '../api-client';
import type { FeatureResponse, FeatureUpdate, FeatureStatus, Complexity, PhaseResponse } from '../types';
import { FEATURE_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
function getStatusPillClass(status: FeatureStatus): string {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'testing': return 'pill pill-yellow';
    case 'completed': return 'pill pill-green';
    case 'rolled_back': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
function getComplexityPillClass(complexity: Complexity): string {
  switch (complexity) {
    case 'low': return 'pill pill-green';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
export default function FeatureDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [feature, setFeature] = useState<FeatureResponse | null>(null);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<FeatureUpdate>({});
  const fetchFeature = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_feature(id);
      setFeature(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const fetchPhases = async () => {
    try {
      const data = await list_phases();
      setPhases(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    fetchFeature();
    fetchPhases();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!feature) return;
    setForm({
      name: feature.name,
      description: feature.description || undefined,
      phase_id: feature.phase_id,
      complexity: feature.complexity,
      angular_components_count: feature.angular_components_count ?? undefined,
      estimated_hours: feature.estimated_hours ?? undefined,
      actual_hours: feature.actual_hours ?? undefined,
      assigned_developer: feature.assigned_developer || undefined,
      status: feature.status,
      test_coverage: feature.test_coverage,
      rollout_percent: feature.rollout_percent,
      notes: feature.notes || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_feature(id, form);
      setFeature(updated);
      setModalOpen(false);
      setToast('Feature updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) {
    return (
      <div className="detail-page">
        <div className="card"><div className="card-body"><span className="loading-spinner"></span> Loading...</div></div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="detail-page">
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
        <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }
  if (!feature) return null;
  return (
    <div className="detail-page">
      <div className="detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{feature.name}</h1>
            <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
              <span className={getStatusPillClass(feature.status)}>{feature.status.replace('_', ' ')}</span>
              <span className={getComplexityPillClass(feature.complexity)}>{feature.complexity}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/features')}>Back</button>
            <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          </div>
        </div>
        <div className="detail-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Phase</div>
              <div className="detail-value">{feature.phase_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Assigned Developer</div>
              <div className="detail-value">{feature.assigned_developer || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Angular Components</div>
              <div className="detail-value">{feature.angular_components_count ?? '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Estimated Hours</div>
              <div className="detail-value">{feature.estimated_hours ?? '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Actual Hours</div>
              <div className="detail-value">{feature.actual_hours ?? '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Test Coverage</div>
              <div className="detail-value">{feature.test_coverage}%</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Rollout Percent</div>
              <div className="detail-value">{feature.rollout_percent}%</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(feature.created_at).toLocaleString()}</div>
            </div>
            {feature.description && (
              <div className="detail-field detail-notes">
                <div className="detail-label">Description</div>
                <div className="detail-value">{feature.description}</div>
              </div>
            )}
            {feature.notes && (
              <div className="detail-field detail-notes">
                <div className="detail-label">Notes</div>
                <div className="detail-value">{feature.notes}</div>
              </div>
            )}
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Feature</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={150} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={form.phase_id || ''} onChange={e => setForm({ ...form, phase_id: e.target.value })}>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={form.complexity || 'low'} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={e => setForm({ ...form, status: e.target.value as FeatureStatus })}>
                    {FEATURE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Components Count</label>
                  <input type="number" className="form-input" value={form.angular_components_count ?? ''} onChange={e => setForm({ ...form, angular_components_count: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" value={form.actual_hours ?? ''} onChange={e => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Developer</label>
                  <input type="text" className="form-input" value={form.assigned_developer || ''} onChange={e => setForm({ ...form, assigned_developer: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" value={form.test_coverage ?? ''} onChange={e => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout Percent (%)</label>
                  <input type="number" className="form-input" value={form.rollout_percent ?? ''} onChange={e => setForm({ ...form, rollout_percent: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={2000} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}