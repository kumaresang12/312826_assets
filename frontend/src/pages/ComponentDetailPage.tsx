import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { ComponentResponse, ComponentUpdateRequest } from '../types';
import { COMPONENT_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS, WAVE_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await get_component(id);
      setItem(res);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!item) return;
    setEditForm({
      name: item.name,
      description: item.description,
      component_type: item.component_type,
      wave: item.wave,
      angular_path: item.angular_path,
      react_path: item.react_path,
      priority: item.priority,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours,
      migration_status: item.migration_status,
      test_coverage: item.test_coverage,
      assignee: item.assignee
    });
    setShowEdit(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_component(id, editForm);
      setToast('Component updated');
      setShowEdit(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Component not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{item.name}</h1>
          <span className={`pill pill-${item.migration_status.replace('_', '-')}`}>{item.migration_status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value">{item.component_type}</div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">Wave {item.wave}</div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className="stars">{'★'.repeat(item.priority)}{'☆'.repeat(5 - item.priority)}</span></div></div>
          <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value" style={{ fontSize: '0.875rem', wordBreak: 'break-all' }}>{item.angular_path}</div></div>
          <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value" style={{ fontSize: '0.875rem', wordBreak: 'break-all' }}>{item.react_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{item.estimated_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{item.actual_hours ?? '-'}</div></div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: 100 }}><div className="progress-fill" style={{ width: `${item.test_coverage || 0}%` }} /></div>
                <span>{(item.test_coverage || 0).toFixed(0)}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
        </div>
        {item.description && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
            <div className="detail-label">Description</div>
            <p style={{ marginTop: '0.5rem' }}>{item.description}</p>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={editForm.component_type || ''} onChange={e => setEditForm({ ...editForm, component_type: e.target.value as ComponentUpdateRequest['component_type'] })}>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={editForm.wave ?? ''} onChange={e => setEditForm({ ...editForm, wave: Number(e.target.value) as ComponentUpdateRequest['wave'] })}>
                    {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Migration Status</label>
                  <select className="form-select" value={editForm.migration_status || ''} onChange={e => setEditForm({ ...editForm, migration_status: e.target.value as ComponentUpdateRequest['migration_status'] })}>
                    {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority ?? ''} onChange={e => setEditForm({ ...editForm, priority: Number(e.target.value) })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p} {'★'.repeat(p)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input className="form-input" value={editForm.angular_path || ''} onChange={e => setEditForm({ ...editForm, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm({ ...editForm, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" min="0" step="0.5" className="form-input" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" min="0" step="0.5" className="form-input" value={editForm.actual_hours ?? ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage ?? ''} onChange={e => setEditForm({ ...editForm, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm({ ...editForm, assignee: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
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