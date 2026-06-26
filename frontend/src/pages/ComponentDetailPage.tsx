import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component } from '../api-client';
import type { ComponentResponse, ComponentUpdate, Wave, ComponentType, ComponentStatus } from '../types';
import { WAVE_OPTIONS, COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';

function getStatusPill(status: string) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
  return map[status] || 'pill-gray';
}

function getWaveBadge(wave: string) {
  const map: Record<string, string> = { wave_1: 'pill-purple', wave_2: 'pill-indigo', wave_3: 'pill-teal' };
  return map[wave] || 'pill-gray';
}

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_component(id);
        setItem(data);
        setForm({
          name: data.name, description: data.description || '', angular_path: data.angular_path, vue_path: data.vue_path,
          wave: data.wave, component_type: data.component_type, status: data.status, priority: data.priority,
          dependencies: data.dependencies, notes: data.notes || ''
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, {
        ...form,
        dependencies: typeof form.dependencies === 'string' ? (form.dependencies as string).split(',').map((s) => s.trim()).filter(Boolean) : form.dependencies
      });
      setItem(updated);
      setEditOpen(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error || !item) return <div className="empty-state"><p className="empty-state-title">Error</p><p>{error || 'Not found'}</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setEditOpen(true)}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(item.status)}`}>{item.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value"><span className={`pill ${getWaveBadge(item.wave)}`}>{item.wave.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value">{item.component_type}</div></div>
            <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{item.priority}</div></div>
            <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value" style={{ wordBreak: 'break-all' }}>{item.angular_path}</div></div>
            <div className="detail-item"><div className="detail-label">Vue Path</div><div className="detail-value" style={{ wordBreak: 'break-all' }}>{item.vue_path}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{item.description || '—'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Dependencies</div><div className="detail-value">{item.dependencies.length > 0 ? item.dependencies.join(', ') : '—'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Notes</div><div className="detail-value">{item.notes || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {editOpen && (
        <div className="modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Component</span><button className="modal-close" onClick={() => setEditOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Angular Path</label><input className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Vue Path</label><input className="form-input" value={form.vue_path || ''} onChange={(e) => setForm({ ...form, vue_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave || ''} onChange={(e) => setForm({ ...form, wave: e.target.value as Wave })}>{WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.component_type || ''} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>{COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>{COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><input type="number" min={1} max={5} className="form-input" value={form.priority || 3} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Dependencies</label><input className="form-input" value={Array.isArray(form.dependencies) ? form.dependencies.join(', ') : form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value.split(',').map((s) => s.trim()) })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleUpdate}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}