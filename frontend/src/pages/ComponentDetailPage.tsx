import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { Component, ComponentUpdate, MigrationStatus, ComponentType } from '../types';
import { COMPONENT_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';

const getMigrationStatusPill = (status: MigrationStatus) => {
  const map: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green' };
  return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
};
const getTypePill = (type: ComponentType) => {
  const map: Record<ComponentType, string> = { smart: 'pill-purple', presentational: 'pill-teal' };
  return <span className={`pill ${map[type]}`}>{type}</span>;
};

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_component(id);
        setComponent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEditModal = () => {
    if (!component) return;
    setForm({
      name: component.name, component_type: component.component_type, migration_status: component.migration_status,
      test_coverage: component.test_coverage, angular_path: component.angular_path, react_path: component.react_path,
      description: component.description, complexity_score: component.complexity_score,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_component(id, form);
      setComponent(updated);
      setModalOpen(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!component) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{component.name}</h1>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            {getTypePill(component.component_type)}
            {getMigrationStatusPill(component.migration_status)}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Test Coverage</div>
              <div className="detail-value">
                <div className="coverage-cell">
                  <span>{component.test_coverage.toFixed(1)}%</span>
                  <div className="progress-bar" style={{ width: 100 }}><div className="progress-fill" style={{ width: `${component.test_coverage}%` }}></div></div>
                </div>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Complexity Score</div>
              <div className="detail-value">{component.complexity_score ?? 'Not set'}</div>
            </div>
            <div className="detail-field full-width">
              <div className="detail-label">Angular Path</div>
              <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: 13 }}>{component.angular_path}</div>
            </div>
            <div className="detail-field full-width">
              <div className="detail-label">React Path</div>
              <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: 13 }}>{component.react_path}</div>
            </div>
            {component.description && (
              <div className="detail-field full-width">
                <div className="detail-label">Description</div>
                <div className="detail-value">{component.description}</div>
              </div>
            )}
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(component.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(component.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={form.component_type || ''} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>
                    {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.migration_status || ''} onChange={(e) => setForm({ ...form, migration_status: e.target.value as MigrationStatus })}>
                    {MIGRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity (1-10)</label>
                  <input type="number" className="form-input" min="1" max="10" value={form.complexity_score ?? ''} onChange={(e) => setForm({ ...form, complexity_score: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}