import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleUpdate } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-purple', completed: 'pill-green' };
const phasePillClass: Record<string, string> = { phase_0: 'pill-gray', phase_1: 'pill-lightblue', phase_2: 'pill-blue', phase_3: 'pill-indigo', phase_4: 'pill-green' };
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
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
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!module) return;
    setForm({ name: module.name, description: module.description || '', phase: module.phase, status: module.status, traffic_percentage: module.traffic_percentage, owner: module.owner || '', target_week: module.target_week || undefined });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_module(id, form);
      setModule(updated);
      setModalOpen(false);
      setToast('Module updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      navigate('/modules');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading module...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button></div>;
  if (!module) return null;
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2>{module.name}</h2>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value"><span className={`pill ${phasePillClass[module.phase]}`}>{module.phase.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass[module.status]}`}>{module.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Traffic</div><div className="detail-value">{module.traffic_percentage}%</div></div>
            <div className="detail-item"><div className="detail-label">Owner</div><div className="detail-value">{module.owner || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Target Week</div><div className="detail-value">{module.target_week ? `Week ${module.target_week}` : '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Defect Count</div><div className="detail-value">{module.defect_count}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(module.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(module.updated_at).toLocaleString()}</div></div>
          </div>
          {module.description && (<div style={{ marginTop: '1.5rem' }}><div className="detail-label">Description</div><div className="detail-value">{module.description}</div></div>)}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Module</h2><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} /></div>
                <div className="form-group"><label className="form-label">Phase</label><select className="form-select" value={form.phase || ''} onChange={e => setForm({ ...form, phase: e.target.value as ModuleUpdate['phase'] })}>{MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as ModuleUpdate['status'] })}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Traffic %</label><input type="number" className="form-input" min={0} max={100} value={form.traffic_percentage ?? ''} onChange={e => setForm({ ...form, traffic_percentage: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Owner</label><input type="text" className="form-input" value={form.owner || ''} onChange={e => setForm({ ...form, owner: e.target.value })} maxLength={100} /></div>
                <div className="form-group"><label className="form-label">Target Week</label><input type="number" className="form-input" min={1} max={40} value={form.target_week ?? ''} onChange={e => setForm({ ...form, target_week: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}