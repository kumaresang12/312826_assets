import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, delete_defect, list_modules } from '../api-client';
import type { DefectResponse, DefectUpdate, ModuleResponse } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
const priorityPillClass: Record<string, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
const statusPillClass: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [defect, setDefect] = useState<DefectResponse | null>(null);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [defectData, moduleData] = await Promise.all([get_defect(id), list_modules({ page_size: 100 })]);
      setDefect(defectData);
      setModules(moduleData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!defect) return;
    setForm({ title: defect.title, description: defect.description || '', priority: defect.priority, status: defect.status, assignee: defect.assignee || '', resolution_notes: defect.resolution_notes || '' });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_defect(id, form);
      setDefect(updated);
      setModalOpen(false);
      setToast('Defect updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      navigate('/defects');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading defect...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button></div>;
  if (!defect) return null;
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2>{defect.defect_number}: {defect.title}</h2>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Module</div><div className="detail-value">{defect.module_name}</div></div>
            <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${priorityPillClass[defect.priority]}`}>{defect.priority}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass[defect.status]}`}>{defect.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{defect.assignee || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(defect.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(defect.updated_at).toLocaleString()}</div></div>
          </div>
          {defect.description && (<div style={{ marginTop: '1.5rem' }}><div className="detail-label">Description</div><div className="detail-value">{defect.description}</div></div>)}
          {defect.resolution_notes && (<div style={{ marginTop: '1.5rem' }}><div className="detail-label">Resolution Notes</div><div className="detail-value">{defect.resolution_notes}</div></div>)}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Defect</h2><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Title</label><input type="text" className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} /></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as DefectUpdate['priority'] })}>{DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as DefectUpdate['status'] })}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Assignee</label><input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} maxLength={100} /></div>
                <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm({ ...form, resolution_notes: e.target.value })} maxLength={1000} /></div>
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