import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { ComponentResponse, ComponentUpdate } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS } from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_component(id);
      setComponent(data);
    } catch (e) {
      setError((e as Error).message);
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
    if (!component) return;
    setForm({
      name: component.name,
      description: component.description || '',
      angular_path: component.angular_path || '',
      react_path: component.react_path || '',
      phase: component.phase,
      status: component.status,
      priority: component.priority,
      estimated_hours: component.estimated_hours || undefined,
      actual_hours: component.actual_hours || undefined,
      assigned_developer: component.assigned_developer || '',
      rollout_percentage: component.rollout_percentage,
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_component(id, form);
      setShowModal(false);
      setToast('Component updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const renderStars = (priority: number) => '★'.repeat(priority) + '☆'.repeat(5 - priority);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!component) return <div className="error">Component not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{component.name}</h1>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <span className={`pill pill-${component.phase}`}>{component.phase}</span>
            <span className={`pill pill-${component.status}`}>{component.status}</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{component.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className="stars">{renderStars(component.priority)}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value">{component.angular_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value">{component.react_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{component.estimated_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{component.actual_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned Developer</div>
            <div className="detail-value">{component.assigned_developer || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Rollout Percentage</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: '100px' }}>
                  <div className="progress-fill" style={{ width: `${component.rollout_percentage}%` }} />
                </div>
                <span>{component.rollout_percentage}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(component.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(component.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as ComponentUpdate['phase'] })}>
                  {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentUpdate['status'] })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1-5)</label>
                <input type="number" min="1" max="5" className="form-input" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input type="number" min="0" max="100" className="form-input" value={form.rollout_percentage ?? ''} onChange={(e) => setForm({ ...form, rollout_percentage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Developer</label>
                <input className="form-input" value={form.assigned_developer || ''} onChange={(e) => setForm({ ...form, assigned_developer: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}