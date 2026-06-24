import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, create_validation } from '../api-client';
import type { ModuleResponse, ModuleUpdate, ModuleStatus, Priority, ValidationCreate } from '../types';
import { MODULE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [validationForm, setValidationForm] = useState<ValidationCreate>({ module_id: '', test_input: '' });

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_module(id);
        setModule(data);
        setValidationForm(f => ({ ...f, module_id: data.id }));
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
      description: module.description || '',
      source_path: module.source_path || '',
      target_path: module.target_path || '',
      status: module.status,
      progress_percent: module.progress_percent,
      has_ai_features: module.has_ai_features,
      ai_capabilities: module.ai_capabilities || '',
      priority: module.priority
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!module) return;
    try {
      const updated = await update_module(module.id, editForm);
      setModule(updated);
      setShowEditModal(false);
      setToast('Module updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleRunValidation = async () => {
    try {
      await create_validation(validationForm);
      setShowValidationModal(false);
      setValidationForm({ module_id: module?.id || '', test_input: '', notes: '' });
      setToast('Validation started');
      navigate('/validations');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading module...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!module) return <div className="empty-state">Module not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{module.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/modules')}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowValidationModal(true)}>Run Validation</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${module.status}`}>{module.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill pill-${module.priority}`}>{module.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: '100px' }}>
                  <div className="progress-fill" style={{ width: `${module.progress_percent}%` }} />
                </div>
                <span>{module.progress_percent}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Source Language</div>
            <div className="detail-value">{module.source_language}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Language</div>
            <div className="detail-value">{module.target_language}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">AI Features</div>
            <div className="detail-value">{module.has_ai_features ? 'Yes' : 'No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Source Path</div>
            <div className="detail-value">{module.source_path || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Path</div>
            <div className="detail-value">{module.target_path || '—'}</div>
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
        {module.description && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description}</div>
          </div>
        )}
        {module.ai_capabilities && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">AI Capabilities</div>
            <div className="detail-value">{module.ai_capabilities}</div>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleStatus }))}>
                {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Progress (%) *</label>
              <input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Source Path</label>
              <input className="form-input" value={editForm.source_path || ''} onChange={e => setEditForm(f => ({ ...f, source_path: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Path</label>
              <input className="form-input" value={editForm.target_path || ''} onChange={e => setEditForm(f => ({ ...f, target_path: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={editForm.priority} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="checkbox-label">
                <input type="checkbox" checked={editForm.has_ai_features || false} onChange={e => setEditForm(f => ({ ...f, has_ai_features: e.target.checked }))} />
                Has AI Features
              </label>
            </div>
            {editForm.has_ai_features && (
              <div className="form-group">
                <label className="form-label">AI Capabilities</label>
                <textarea className="form-textarea" value={editForm.ai_capabilities || ''} onChange={e => setEditForm(f => ({ ...f, ai_capabilities: e.target.value }))} />
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showValidationModal && (
        <div className="modal-overlay" onClick={() => setShowValidationModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Run Validation</h2>
              <button className="btn-icon" onClick={() => setShowValidationModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Module</label>
              <input className="form-input" value={module.name} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Test Input *</label>
              <textarea className="form-textarea" value={validationForm.test_input} onChange={e => setValidationForm(f => ({ ...f, test_input: e.target.value }))} placeholder="Enter test input data..." />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={validationForm.notes || ''} onChange={e => setValidationForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowValidationModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRunValidation} disabled={!validationForm.test_input}>Run</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}