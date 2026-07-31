import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_phases } from '../api-client';
import type { ComponentResponse, ComponentUpdate, PhaseResponse, ComponentStatus, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
const statusPillClass: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  migrated: 'pill-yellow',
  testing: 'pill-orange',
  verified: 'pill-green',
};
const complexityPillClass: Record<Complexity, string> = {
  low: 'pill-green',
  medium: 'pill-yellow',
  high: 'pill-orange',
  critical: 'pill-red',
};
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [compData, phasesData] = await Promise.all([get_component(id), list_phases()]);
      setComponent(compData);
      setPhases(phasesData);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!component) return;
    setForm({
      name: component.name,
      angular_path: component.angular_path,
      react_path: component.react_path,
      complexity: component.complexity,
      status: component.status,
      phase_id: component.phase_id,
      description: component.description || '',
      estimated_hours: component.estimated_hours || undefined,
      actual_hours: component.actual_hours,
      test_coverage: component.test_coverage,
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_component(id, form);
      setToast('Component updated successfully');
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getCoverageClass = (coverage: number | null) => {
    if (coverage === null) return '';
    if (coverage < 50) return 'red';
    if (coverage < 80) return 'yellow';
    return 'green';
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!component) return <div className="error-message">Component not found</div>;
  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Components</button>
      <div className="page-header">
        <h1 className="page-title">{component.name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusPillClass[component.status]}`}>{component.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value"><span className={`pill ${complexityPillClass[component.complexity]}`}>{component.complexity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">{component.phase_name || 'Not assigned'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Open Issues</div>
            <div className="detail-value">{component.open_issues_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{component.angular_path}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{component.react_path || 'Not set'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{component.estimated_hours ?? 'Not set'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{component.actual_hours ?? 'Not set'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">
              {component.test_coverage !== null ? (
                <span className="coverage-indicator">
                  <span className={`coverage-dot ${getCoverageClass(component.test_coverage)}`} />
                  {component.test_coverage.toFixed(1)}%
                </span>
              ) : 'Not set'}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(component.created_at).toLocaleString()}</div>
          </div>
        </div>
        {component.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value" style={{ marginTop: '0.5rem' }}>{component.description}</div>
          </div>
        )}
        {component.dependencies.length > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Dependencies</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              {component.dependencies.map((dep, i) => (
                <span key={i} className="pill pill-gray">{dep}</span>
              ))}
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || 'medium'} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase_id || ''} onChange={(e) => setForm({ ...form, phase_id: e.target.value || null })}>
                  <option value="">No Phase</option>
                  {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" value={form.actual_hours ?? ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input className="form-input" type="number" step="0.1" min="0" max="100" value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}