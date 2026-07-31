import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect } from '../api-client';
import type { DefectResponse, DefectUpdate } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [defect, setDefect] = useState<DefectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_defect(id);
      setDefect(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!defect) return;
    setEditForm({
      title: defect.title,
      description: defect.description,
      severity: defect.severity,
      status: defect.status,
      assigned_to: defect.assigned_to ?? undefined,
      resolution_notes: defect.resolution_notes ?? undefined,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_defect(id, editForm);
      setShowEditModal(false);
      setToast('Defect updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!defect) return <div className="error-message">Defect not found</div>;

  return (
    <div className="detail-page">
      <a className="back-link" onClick={() => navigate('/defects')} style={{ cursor: 'pointer' }}>
        ← Back to Defects
      </a>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{defect.defect_number}: {defect.title}</h1>
          <div className="detail-meta">
            <span className={`pill pill-${defect.severity}`}>{defect.severity}</span>
            <span className={`pill pill-${defect.status}`}>{defect.status.replace('_', ' ')}</span>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
      </div>
      <div className="detail-card">
        <h3 className="detail-section-title">Details</h3>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-item-label">Description</div>
            <div className="detail-item-value">{defect.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Component</div>
            <div className="detail-item-value">{defect.component_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Reported By</div>
            <div className="detail-item-value">{defect.reported_by || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Assigned To</div>
            <div className="detail-item-value">{defect.assigned_to || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Resolution Notes</div>
            <div className="detail-item-value">{defect.resolution_notes || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Created</div>
            <div className="detail-item-value">{new Date(defect.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-item-label">Updated</div>
            <div className="detail-item-value">{new Date(defect.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  className="form-input"
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select
                  className="form-select"
                  value={editForm.severity || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, severity: e.target.value as DefectUpdate['severity'] }))}
                >
                  {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as DefectUpdate['status'] }))}
                >
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input
                  className="form-input"
                  value={editForm.assigned_to || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, assigned_to: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.resolution_notes || ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, resolution_notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}