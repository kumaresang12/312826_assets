import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module } from '../api-client';
import type { ModuleResponse, ModuleUpdate, ModuleStatus, ModulePhase } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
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
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      description: module.description || '',
      component_count: module.component_count,
      status: module.status,
      phase: module.phase,
      priority: module.priority,
      progress_percent: module.progress_percent,
      target_completion_date: module.target_completion_date || '',
      owner: module.owner || '',
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_module(id, editForm);
      setModule(updated);
      setShowEdit(false);
      setToast('Module updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!module) return null;
  return (
    <div className="detail-page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate('/modules')}>← Back</button>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{module.name}</h1>
            <span className={`pill pill-${module.status}`}>{module.status.replace('_', ' ')}</span>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">{module.phase.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className="priority-badge">{Array.from({ length: 5 }).map((_, i) => <span key={i} className={i < module.priority ? 'star' : 'star-empty'}>★</span>)}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value"><div className="progress-bar"><div className="progress-fill" style={{ width: `${module.progress_percent}%` }} /></div><div className="progress-text">{module.progress_percent}%</div></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Component Count</div>
            <div className="detail-value">{module.component_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Owner</div>
            <div className="detail-value">{module.owner || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Date</div>
            <div className="detail-value">{module.target_completion_date ? new Date(module.target_completion_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(module.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(module.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Count</label>
                <input type="number" className="form-input" min={1} max={500} value={editForm.component_count || ''} onChange={(e) => setEditForm({ ...editForm, component_count: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={editForm.phase || ''} onChange={(e) => setEditForm({ ...editForm, phase: e.target.value as ModulePhase })}>
                  {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority (1-5)</label>
                <input type="number" className="form-input" min={1} max={5} value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Progress %</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent ?? ''} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_completion_date || ''} onChange={(e) => setEditForm({ ...editForm, target_completion_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={editForm.owner || ''} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}