import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, list_components } from '../api-client';
import type { DefectResponse, DefectUpdate, DefectPriority, DefectStatus, ComponentResponse } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

const priorityPill = (p: DefectPriority) => {
  const cls = p === 'P0' ? 'pill-red' : p === 'P1' ? 'pill-orange' : p === 'P2' ? 'pill-yellow' : 'pill-gray';
  return <span className={`pill ${cls}`}>{p}</span>;
};
const statusPill = (s: DefectStatus) => {
  const cls = s === 'open' ? 'pill-red' : s === 'in_progress' ? 'pill-blue' : s === 'resolved' ? 'pill-green' : 'pill-gray';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
};

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<DefectResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_defect(id);
        setItem(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await list_components({ page_size: 100 });
        setComponents(data.items);
      } catch (e) { /* ignore */ }
    };
    load();
  }, []);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      title: item.title,
      description: item.description || undefined,
      priority: item.priority,
      status: item.status,
      component_id: item.component_id || undefined,
      assignee: item.assignee || undefined,
      steps_to_reproduce: item.steps_to_reproduce || undefined,
      expected_behavior: item.expected_behavior || undefined,
      actual_behavior: item.actual_behavior || undefined,
      resolution_notes: item.resolution_notes || undefined
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_defect(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Defect updated');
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
        <h2 style={{ marginBottom: '0.5rem' }}>{item.defect_number}</h2>
        <h3 style={{ marginBottom: '1.5rem', fontWeight: 400 }}>{item.title}</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{priorityPill(item.priority)}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{statusPill(item.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{item.component_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee || '-'}</div></div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Steps to Reproduce</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.steps_to_reproduce || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Expected Behavior</div><div className="detail-value">{item.expected_behavior || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Behavior</div><div className="detail-value">{item.actual_behavior || '-'}</div></div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Resolution Notes</div><div className="detail-value">{item.resolution_notes || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Defect</span>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as DefectPriority })}>
                    {DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">Select...</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm({ ...form, resolution_notes: e.target.value })} />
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