import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentUpdate, MigrationStatus, ComponentType, StateType, Priority } from '../types';
import { COMPONENT_TYPE_OPTIONS, STATE_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

const getStatusPillClass = (status: MigrationStatus) => {
  const map: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
  return map[status];
};

const getPriorityPillClass = (p: Priority) => {
  const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p];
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

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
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

  const openEditModal = () => {
    if (!component) return;
    setForm({
      name: component.name,
      description: component.description,
      component_type: component.component_type,
      state_type: component.state_type,
      migration_status: component.migration_status,
      phase: component.phase,
      priority: component.priority,
      typescript_coverage: component.typescript_coverage,
      react_path: component.react_path,
      angular_path: component.angular_path,
      notes: component.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      await update_component(id, form);
      setToast('Component updated');
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      navigate('/components');
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) return <div className="loading">Loading component...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Go Back</button></div>;
  if (!component) return null;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/components')}>← Back</button>
          <h1 className="page-title">{component.name}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Component Type</div>
            <div className="detail-value"><span className="pill pill-gray">{component.component_type}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">State Type</div>
            <div className="detail-value"><span className="pill pill-gray">{component.state_type}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Migration Status</div>
            <div className="detail-value"><span className={`pill ${getStatusPillClass(component.migration_status)}`}>{component.migration_status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">Phase {component.phase}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill ${getPriorityPillClass(component.priority)}`}>{component.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">TypeScript Coverage</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${component.typescript_coverage}%` }} /></div>
                <span>{component.typescript_coverage}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{component.react_path}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{component.angular_path || '-'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{component.description || 'No description'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{component.notes || 'No notes'}</div>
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
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Component Type</label>
                  <select className="form-select" value={form.component_type || ''} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>
                    {COMPONENT_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">State Type</label>
                  <select className="form-select" value={form.state_type || ''} onChange={(e) => setForm({ ...form, state_type: e.target.value as StateType })}>
                    {STATE_TYPE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Migration Status</label>
                  <select className="form-select" value={form.migration_status || ''} onChange={(e) => setForm({ ...form, migration_status: e.target.value as MigrationStatus })}>
                    {MIGRATION_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={form.phase || 1} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {[1,2,3,4,5,6,7,8].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">TypeScript Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.typescript_coverage ?? 0} onChange={(e) => setForm({ ...form, typescript_coverage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input type="text" className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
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