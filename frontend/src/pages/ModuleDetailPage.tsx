import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, delete_module } from '../api-client';
import type { Module, ModuleUpdate, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS } from '../types';

const statusPillClass: Record<ModuleStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  completed: 'pill-green',
  rolled_back: 'pill-red',
};

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [module, setModule] = useState<Module | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const loadModule = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_module(id);
      setModule(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModule();
  }, [id]);

  const handleEdit = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      description: module.description,
      status: module.status,
      total_components: module.total_components,
      migrated_components: module.migrated_components,
      target_date: module.target_date,
      assigned_lead: module.assigned_lead,
      notes: module.notes,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_module(id, editForm);
      setShowEditModal(false);
      setToast('Module updated successfully');
      loadModule();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted');
      navigate('/modules');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!module) return <div className="error-message">Module not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h2 className="detail-title">{module.name}</h2>
          <span className={`pill ${statusPillClass[module.status]}`} style={{ marginTop: '0.5rem', display: 'inline-block' }}>{module.status.replace('_', ' ')}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Phase</div>
              <div className="detail-value">{module.phase.replace('_', ' ')}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Assigned Lead</div>
              <div className="detail-value">{module.assigned_lead}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Progress</div>
              <div className="detail-value">
                <div className="progress-bar" style={{ width: '200px' }}>
                  <div className="progress-fill" style={{ width: `${module.progress_percent}%` }}></div>
                </div>
                <div className="progress-text">{module.progress_percent.toFixed(0)}% ({module.migrated_components}/{module.total_components} components)</div>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Target Date</div>
              <div className="detail-value">{module.target_date}</div>
            </div>
            <div className="detail-field detail-value full-width">
              <div className="detail-label">Description</div>
              <div className="detail-value">{module.description || '-'}</div>
            </div>
            <div className="detail-field detail-value full-width">
              <div className="detail-label">Notes</div>
              <div className="detail-value">{module.notes || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(module.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(module.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Module</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Total Components</label>
                <input type="number" className="form-input" min={1} value={editForm.total_components || 0} onChange={(e) => setEditForm((f) => ({ ...f, total_components: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Migrated Components</label>
                <input type="number" className="form-input" min={0} value={editForm.migrated_components || 0} onChange={(e) => setEditForm((f) => ({ ...f, migrated_components: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm((f) => ({ ...f, target_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Lead</label>
                <input type="text" className="form-input" value={editForm.assigned_lead || ''} onChange={(e) => setEditForm((f) => ({ ...f, assigned_lead: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}