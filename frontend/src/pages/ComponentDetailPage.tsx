import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { ComponentResponse, ComponentUpdate } from '../types';
import { STATUS_OPTIONS, WAVE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}
function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_component(id);
        setItem(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description || undefined,
      angular_path: item.angular_path,
      react_path: item.react_path || undefined,
      wave: item.wave,
      status: item.status,
      complexity: item.complexity || undefined,
      assignee: item.assignee || undefined,
      notes: item.notes || undefined,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_component(id, form);
      setItem(updated);
      setShowModal(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="error">Component not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value"><span className={`pill pill-${item.wave}`}>{item.wave.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value">{item.complexity ? <span className={`pill pill-${item.complexity}`}>{item.complexity}</span> : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{item.assignee || '-'}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{item.angular_path}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{item.react_path || '-'}</div>
          </div>
          <div className="detail-item detail-full">
            <div className="detail-label">Notes</div>
            <div className="detail-value">{item.notes || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDate(item.created_at)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{formatDate(item.updated_at)}</div>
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
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input type="text" className="form-input" value={form.angular_path || ''} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input type="text" className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave || ''} onChange={e => setForm(f => ({ ...f, wave: e.target.value as ComponentUpdate['wave'] }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as ComponentUpdate['complexity'] || undefined }))}>
                  <option value="">Select...</option>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
export default ComponentDetailPage;