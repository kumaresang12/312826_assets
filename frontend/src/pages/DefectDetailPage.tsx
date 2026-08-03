import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect } from '../api-client';
import type { DefectResponse, DefectUpdate, DefectSeverity, DefectStatus } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
const severityColors: Record<DefectSeverity, string> = {
  critical: 'pill-red',
  high: 'pill-orange',
  medium: 'pill-yellow',
  low: 'pill-gray',
};
const statusColors: Record<DefectStatus, string> = {
  open: 'pill-red',
  in_progress: 'pill-blue',
  resolved: 'pill-green',
  closed: 'pill-gray',
};
export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<DefectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editData, setEditData] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_defect(id);
        setItem(data);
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
    if (!item) return;
    setEditData({
      title: item.title,
      description: item.description || '',
      severity: item.severity,
      status: item.status,
      assigned_to: item.assigned_to || '',
      resolution_notes: item.resolution_notes || '',
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_defect(id, editData);
      setItem(updated);
      setShowEdit(false);
      setToast('Defect updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading defect...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return <div className="error-message">Defect not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div style={{ marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>{item.defect_number}</div>
          <h1 className="detail-title">{item.title}</h1>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <span className={`pill ${severityColors[item.severity]}`}>{item.severity}</span>
            <span className={`pill ${statusColors[item.status]}`}>{item.status.replace('_', ' ')}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Application</div>
              <div className="detail-value">{item.application_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Reported By</div>
              <div className="detail-value">{item.reported_by || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Assigned To</div>
              <div className="detail-value">{item.assigned_to || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
            </div>
          </div>
          {item.description && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description}</div>
            </div>
          )}
          {item.resolution_notes && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Resolution Notes</div>
              <div className="detail-value">{item.resolution_notes}</div>
            </div>
          )}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={editData.title || ''} onChange={(e) => setEditData({ ...editData, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={editData.severity || 'medium'} onChange={(e) => setEditData({ ...editData, severity: e.target.value as DefectSeverity })}>
                  {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editData.status || 'open'} onChange={(e) => setEditData({ ...editData, status: e.target.value as DefectStatus })}>
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editData.assigned_to || ''} onChange={(e) => setEditData({ ...editData, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editData.resolution_notes || ''} onChange={(e) => setEditData({ ...editData, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}