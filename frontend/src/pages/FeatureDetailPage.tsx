import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_feature, update_feature, list_waves } from '../api-client';
import type { FeatureResponse, FeatureUpdate, WaveResponse, FeaturePriority, FeatureStatus } from '../types';
import { FEATURE_PRIORITY_OPTIONS, FEATURE_STATUS_OPTIONS } from '../types';
export default function FeatureDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [feature, setFeature] = useState<FeatureResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FeatureUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [featureData, wavesData] = await Promise.all([
          get_feature(id),
          list_waves(),
        ]);
        setFeature(featureData);
        setWaves(wavesData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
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
      description: feature.description || '',
      wave_id: feature.wave_id,
      priority: feature.priority,
      status: feature.status,
      angular_component: feature.angular_component || '',
      react_component: feature.react_component || '',
      estimated_hours: feature.estimated_hours || undefined,
      actual_hours: feature.actual_hours || undefined,
      assigned_to: feature.assigned_to || '',
      test_coverage: feature.test_coverage,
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
  const getCoverageBadgeClass = (coverage: number) => {
    if (coverage < 50) return 'coverage-low';
    if (coverage < 80) return 'coverage-medium';
    return 'coverage-high';
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!feature) return <div className="empty-state"><div className="empty-state-text">Feature not found</div></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <button className="detail-back" onClick={() => navigate('/features')}>← Back to Features</button>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Feature</button>
      </div>
      <div className="detail-card">
        <div className="detail-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{feature.feature_code}</div>
              <h1 style={{ fontSize: '24px', margin: '8px 0' }}>{feature.name}</h1>
              <div style={{ display: 'flex', gap: '8px' }}>
                <span className={`pill pill-${feature.priority}`}>{feature.priority}</span>
                <span className={`pill pill-${feature.status.replace('_', '-')}`}>{feature.status.replace('_', ' ')}</span>
              </div>
            </div>
            <span className={`coverage-badge ${getCoverageBadgeClass(feature.test_coverage)}`}>{feature.test_coverage}% Coverage</span>
          </div>
          {feature.description && <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>{feature.description}</p>}
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Details</div>
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Wave</div>
              <div className="detail-field-value">{feature.wave_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Assigned To</div>
              <div className="detail-field-value">{feature.assigned_to || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Angular Component</div>
              <div className="detail-field-value">{feature.angular_component || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">React Component</div>
              <div className="detail-field-value">{feature.react_component || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Estimated Hours</div>
              <div className="detail-field-value">{feature.estimated_hours ?? '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Actual Hours</div>
              <div className="detail-field-value">{feature.actual_hours ?? '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Defect Count</div>
              <div className="detail-field-value">{feature.defect_count}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Created</div>
              <div className="detail-field-value">{new Date(feature.created_at).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Feature</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={2000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value })}>
                    {waves.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as FeaturePriority })}>
                    {FEATURE_PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as FeatureStatus })}>
                    {FEATURE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Component</label>
                  <input type="text" className="form-input" value={form.angular_component || ''} onChange={(e) => setForm({ ...form, angular_component: e.target.value })} maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Component</label>
                  <input type="text" className="form-input" value={form.react_component || ''} onChange={(e) => setForm({ ...form, react_component: e.target.value })} maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" value={form.actual_hours || ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input type="text" className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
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