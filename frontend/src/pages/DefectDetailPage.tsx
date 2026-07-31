import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { Defect, DefectUpdate, Priority, DefectStatus, Component } from '../types';
import { PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Defect | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [data, comps] = await Promise.all([get_defect(id), list_components({ page_size: 100 })]);
        setItem(data);
        setComponents(comps.items);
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
    setForm({ title: item.title, description: item.description, priority: item.priority, status: item.status, component_id: item.component_id || undefined, assignee: item.assignee || '', resolution: item.resolution || '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_defect(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Defect updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      navigate('/defects');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="error">Defect not found</div>;

  const priorityPillClass = { p1: 'pill-red', p2: 'pill-orange', p3: 'pill-amber', p4: 'pill-gray' }[item.priority];
  const statusPillClass = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' }[item.status];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.defect_number}: {item.title}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${priorityPillClass}`}>{item.priority.toUpperCase()}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass}`}>{item.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{item.component_id ? <span className="link" onClick={() => navigate(`/components/${item.component_id}`)}>{item.component_name}</span> : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Reporter</div><div className="detail-value">{item.reporter}</div></div>
          <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          {item.resolved_at && <div className="detail-item"><div className="detail-label">Resolved</div><div className="detail-value">{new Date(item.resolved_at).toLocaleString()}</div></div>}
        </div>
        <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.description}</div></div>
        {item.resolution && <div style={{ marginTop: '1rem' }}><div className="detail-label">Resolution</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.resolution}</div></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                      {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                      {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">No component</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution</label>
                  <textarea className="form-textarea" value={form.resolution || ''} onChange={(e) => setForm({ ...form, resolution: e.target.value })} />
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