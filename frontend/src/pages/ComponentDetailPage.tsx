import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentUpdate, ComponentStatus, Module, Complexity, Wave } from '../types';
import { COMPONENT_STATUS_OPTIONS, MODULE_OPTIONS, WAVE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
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

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({ name: item.name, description: item.description || '', module: item.module, status: item.status, wave: item.wave, angular_path: item.angular_path, react_path: item.react_path || '', complexity: item.complexity, assignee: item.assignee || '', estimated_hours: item.estimated_hours || undefined, actual_hours: item.actual_hours || undefined, notes: item.notes || '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      navigate('/components');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="error">Component not found</div>;

  const statusPillClass = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-amber', verified: 'pill-green' }[item.status];
  const complexityPillClass = { low: 'pill-green', medium: 'pill-amber', high: 'pill-red' }[item.complexity];
  const waveBadgeClass = { 1: 'badge-blue', 2: 'badge-purple', 3: 'badge-indigo' }[item.wave];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Module</div><div className="detail-value"><span className="pill pill-gray">{item.module}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass}`}>{item.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value"><span className={`badge ${waveBadgeClass}`}>Wave {item.wave}</span></div></div>
          <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value"><span className={`pill ${complexityPillClass}`}>{item.complexity}</span></div></div>
          <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{item.estimated_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{item.actual_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value" style={{ wordBreak: 'break-all' }}>{item.angular_path}</div></div>
          <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value" style={{ wordBreak: 'break-all' }}>{item.react_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
        </div>
        {item.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{item.description}</div></div>}
        {item.notes && <div style={{ marginTop: '1rem' }}><div className="detail-label">Notes</div><div className="detail-value">{item.notes}</div></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Module</label>
                    <select className="form-select" value={form.module || ''} onChange={(e) => setForm({ ...form, module: e.target.value as Module })}>
                      {MODULE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                      {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Wave</label>
                    <select className="form-select" value={form.wave || ''} onChange={(e) => setForm({ ...form, wave: Number(e.target.value) as Wave })}>
                      {WAVE_OPTIONS.map((w) => <option key={w} value={w}>Wave {w}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Complexity</label>
                    <select className="form-select" value={form.complexity || ''} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                      {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input className="form-input" type="number" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input className="form-input" type="number" min="0" step="0.5" value={form.actual_hours ?? ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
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