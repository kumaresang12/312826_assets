import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module } from '../api-client';
import type { ModuleResponse, ModuleUpdate, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS } from '../types';
const statusPillClass = (s: ModuleStatus) => {
  const map: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
  return map[s] || 'pill-gray';
};
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_module(id);
        setModule(data);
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
    if (!module) return;
    setForm({ name: module.name, description: module.description || '', phase: module.phase, priority: module.priority, start_week: module.start_week, end_week: module.end_week, status: module.status, progress: module.progress, test_coverage: module.test_coverage ?? undefined, notes: module.notes || '' });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_module(id, form);
      setModule(updated);
      setModalOpen(false);
      setToast('Module updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading module...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p><button className="btn btn-secondary" onClick={() => navigate('/modules')}>Back to Modules</button></div>;
  if (!module) return null;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/modules')} style={{ marginBottom: '12px' }}>← Back</button>
          <h1 className="page-title">{module.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Module</button>
      </div>
      <div className="card" style={{ padding: '24px' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value">Phase {module.phase}</div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{module.priority}</div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{module.progress}%</div></div>
          <div className="detail-item"><div className="detail-label">Start Week</div><div className="detail-value">Week {module.start_week}</div></div>
          <div className="detail-item"><div className="detail-label">End Week</div><div className="detail-value">Week {module.end_week}</div></div>
          <div className="detail-item"><div className="detail-label">Test Coverage</div><div className="detail-value">{module.test_coverage !== null ? `${module.test_coverage}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(module.created_at).toLocaleDateString()}</div></div>
        </div>
        {module.description && (<div style={{ marginTop: '20px' }}><div className="detail-label">Description</div><p style={{ marginTop: '8px' }}>{module.description}</p></div>)}
        {module.notes && (<div style={{ marginTop: '20px' }}><div className="detail-label">Notes</div><p style={{ marginTop: '8px' }}>{module.notes}</p></div>)}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={form.phase || 1} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {[1, 2, 3, 4].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority (1-10)</label>
                  <input type="number" className="form-input" min={1} max={10} value={form.priority || 5} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Week</label>
                  <input type="number" className="form-input" min={1} max={26} value={form.start_week || 1} onChange={(e) => setForm({ ...form, start_week: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Week</label>
                  <input type="number" className="form-input" min={1} max={26} value={form.end_week || 2} onChange={(e) => setForm({ ...form, end_week: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleStatus })}>
                    {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.progress ?? 0} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}