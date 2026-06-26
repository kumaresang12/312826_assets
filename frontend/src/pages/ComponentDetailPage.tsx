import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { Component, ComponentUpdate, ComponentStatus, Priority, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS, COMPLEXITY_OPTIONS, WAVE_OPTIONS } from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);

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
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description || '',
      react_path: item.react_path || '',
      wave: item.wave,
      priority: item.priority,
      status: item.status,
      complexity: item.complexity,
      estimated_hours: item.estimated_hours || undefined,
      actual_hours: item.actual_hours || undefined,
      assignee: item.assignee || '',
      notes: item.notes || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_component(id, form);
      setToast('Component updated');
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return null;

  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value"><span className={`pill pill-${item.priority}`}>{item.priority}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Wave</div>
              <div className="detail-value">Wave {item.wave}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Complexity</div>
              <div className="detail-value">{item.complexity}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Angular Path</div>
              <div className="detail-value">{item.angular_path}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">React Path</div>
              <div className="detail-value">{item.react_path || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Estimated Hours</div>
              <div className="detail-value">{item.estimated_hours ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual Hours</div>
              <div className="detail-value">{item.actual_hours ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assignee</div>
              <div className="detail-value">{item.assignee || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleDateString()}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description || '-'}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Notes</div>
              <div className="detail-value">{item.notes || '-'}</div>
            </div>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave || 1} onChange={e => setForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ComponentStatus }))}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || 'moderate'} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} min="0" step="0.5" />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={form.actual_hours || ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} min="0" step="0.5" />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}