import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, delete_defect } from '../api-client';
import type { Defect, DefectUpdate, DefectPriority, DefectStatus } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

const priorityPillClass: Record<DefectPriority, string> = {
  p0: 'pill-red',
  p1: 'pill-orange',
  p2: 'pill-yellow',
  p3: 'pill-gray',
};
const statusPillClass: Record<DefectStatus, string> = {
  open: 'pill-red',
  in_progress: 'pill-blue',
  resolved: 'pill-green',
  closed: 'pill-gray',
};

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [defect, setDefect] = useState<Defect | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const loadDefect = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_defect(id);
      setDefect(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDefect();
  }, [id]);

  const handleEdit = () => {
    if (!defect) return;
    setEditForm({
      title: defect.title,
      description: defect.description,
      priority: defect.priority,
      status: defect.status,
      assignee: defect.assignee,
      resolution_notes: defect.resolution_notes,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_defect(id, editForm);
      setShowEditModal(false);
      setToast('Defect updated successfully');
      loadDefect();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted');
      navigate('/defects');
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
  if (!defect) return <div className="error-message">Defect not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h2 className="detail-title">{defect.defect_number}: {defect.title}</h2>
          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
            <span className={`pill ${priorityPillClass[defect.priority]}`}>{defect.priority.toUpperCase()}</span>
            <span className={`pill ${statusPillClass[defect.status]}`}>{defect.status.replace('_', ' ')}</span>
          </div>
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
              <div className="detail-label">Module</div>
              <div className="detail-value">{defect.module_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Reporter</div>
              <div className="detail-value">{defect.reporter}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Assignee</div>
              <div className="detail-value">{defect.assignee || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(defect.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field detail-value full-width">
              <div className="detail-label">Description</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{defect.description}</div>
            </div>
            {defect.resolved_at && (
              <div className="detail-field">
                <div className="detail-label">Resolved At</div>
                <div className="detail-value">{new Date(defect.resolved_at).toLocaleString()}</div>
              </div>
            )}
            {defect.resolution_notes && (
              <div className="detail-field detail-value full-width">
                <div className="detail-label">Resolution Notes</div>
                <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{defect.resolution_notes}</div>
              </div>
            )}
            <div className="detail-field">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(defect.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Defect</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as DefectPriority }))}>
                  {DEFECT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as DefectStatus }))}>
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm((f) => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm((f) => ({ ...f, resolution_notes: e.target.value }))} />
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