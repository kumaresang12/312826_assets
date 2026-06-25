import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentUpdate } from '../types';
import { STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, MIGRATION_WAVE_OPTIONS } from '../types';

const statusPill: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' };
const typePill: Record<string, string> = { vue_component: 'pill-blue', vuex_store: 'pill-purple', router: 'pill-orange', service: 'pill-teal', directive: 'pill-pink' };
const wavePill: Record<string, string> = { foundation: 'pill-indigo', core_services: 'pill-blue', critical_features: 'pill-orange', secondary_features: 'pill-teal', optimization: 'pill-green' };

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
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

  useEffect(() => { loadData(); }, [id]);

  const openEdit = () => {
    if (!item) return;
    setEditForm({
      name: item.name, description: item.description, angularjs_path: item.angularjs_path,
      component_type: item.component_type, migration_wave: item.migration_wave, status: item.status,
      priority: item.priority, estimated_hours: item.estimated_hours, actual_hours: item.actual_hours, notes: item.notes
    });
    setShowEdit(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setSubmitting(true);
    try {
      await update_component(item.id, editForm);
      setShowEdit(false);
      setToast('Component updated');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!item || !window.confirm(`Delete component "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      navigate('/components');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return <div className="error-message">Component not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/components')}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>{item.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-card">
        <div className="detail-section">
          <h3 className="detail-section-title">Overview</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Component Type</div><div className="detail-value"><span className={`pill ${typePill[item.component_type]}`}>{item.component_type.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Migration Wave</div><div className="detail-value"><span className={`pill ${wavePill[item.migration_wave]}`}>{item.migration_wave.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPill[item.status]}`}>{item.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className="priority-stars">{'★'.repeat(item.priority)}{'☆'.repeat(5 - item.priority)}</span></div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Paths</h3>
          <div className="detail-grid">
            <div className="detail-item detail-value full"><div className="detail-label">Vue Path</div><div className="detail-value" style={{ fontFamily: 'monospace' }}>{item.vue_path}</div></div>
            <div className="detail-item detail-value full"><div className="detail-label">AngularJS Path</div><div className="detail-value" style={{ fontFamily: 'monospace' }}>{item.angularjs_path || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Time Tracking</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{item.estimated_hours}h</div></div>
            <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{item.actual_hours !== null ? `${item.actual_hours}h` : '-'}</div></div>
          </div>
        </div>
        {item.description && (
          <div className="detail-section">
            <h3 className="detail-section-title">Description</h3>
            <p>{item.description}</p>
          </div>
        )}
        {item.notes && (
          <div className="detail-section">
            <h3 className="detail-section-title">Notes</h3>
            <p>{item.notes}</p>
          </div>
        )}
        <div className="detail-section">
          <h3 className="detail-section-title">Timestamps</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Component</h2><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="form-input" required value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">AngularJS Path</label><input className="form-input" value={editForm.angularjs_path || ''} onChange={e => setEditForm(f => ({ ...f, angularjs_path: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label required">Component Type</label><select className="form-select" required value={editForm.component_type || ''} onChange={e => setEditForm(f => ({ ...f, component_type: e.target.value as typeof editForm.component_type }))}>{COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Migration Wave</label><select className="form-select" required value={editForm.migration_wave || ''} onChange={e => setEditForm(f => ({ ...f, migration_wave: e.target.value as typeof editForm.migration_wave }))}>{MIGRATION_WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Status</label><select className="form-select" required value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>{STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Priority (1-5)</label><input className="form-input" type="number" min={1} max={5} required value={editForm.priority || 1} onChange={e => setEditForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Estimated Hours</label><input className="form-input" type="number" min={0} step={0.5} required value={editForm.estimated_hours || 0} onChange={e => setEditForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Actual Hours</label><input className="form-input" type="number" min={0} step={0.5} value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}