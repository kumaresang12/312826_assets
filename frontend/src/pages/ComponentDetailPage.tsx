import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { ComponentResponse, ComponentUpdate, ComponentStatus, ComponentPhase, ComponentComplexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_PHASE_OPTIONS, COMPONENT_COMPLEXITY_OPTIONS } from '../types';

const statusPill = (s: ComponentStatus) => {
  const cls = s === 'not_started' ? 'pill-gray' : s === 'in_progress' ? 'pill-blue' : s === 'testing' ? 'pill-yellow' : 'pill-green';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
};
const phasePill = (p: ComponentPhase) => {
  const cls = p === 'foundation' ? 'pill-purple' : p === 'pilot' ? 'pill-orange' : p === 'core_features' ? 'pill-blue' : p === 'complex_features' ? 'pill-indigo' : 'pill-teal';
  return <span className={`pill ${cls}`}>{p.replace('_', ' ')}</span>;
};

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});

  useEffect(() => {
    if (!id) return;
    const load = async () => {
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
    load();
  }, [id]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description || undefined,
      angular_path: item.angular_path || undefined,
      react_path: item.react_path || undefined,
      phase: item.phase,
      status: item.status,
      complexity: item.complexity || undefined,
      assignee: item.assignee || undefined,
      estimated_hours: item.estimated_hours || undefined,
      actual_hours: item.actual_hours || undefined,
      notes: item.notes || undefined
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_component(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!item) return null;

  return (
    <div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1.5rem' }}>{item.name}</h2>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value">{phasePill(item.phase)}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{statusPill(item.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value">{item.complexity || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value">{item.angular_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value">{item.react_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{item.estimated_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{item.actual_hours ?? '-'}</div></div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Notes</div><div className="detail-value">{item.notes || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Component</span>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={form.phase || ''} onChange={e => setForm({ ...form, phase: e.target.value as ComponentPhase })}>
                    {COMPONENT_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={form.complexity || ''} onChange={e => setForm({ ...form, complexity: e.target.value as ComponentComplexity || undefined })}>
                    <option value="">Select...</option>
                    {COMPONENT_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input className="form-input" type="number" min="0" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input className="form-input" type="number" min="0" value={form.actual_hours ?? ''} onChange={e => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}