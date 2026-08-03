import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect } from '../api-client';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import type { DefectResponse, DefectUpdate, DefectSeverity, DefectStatus } from '../types';
const severityPillClass: Record<DefectSeverity, string> = {
  p0_critical: 'pill-red',
  p1_high: 'pill-orange',
  p2_medium: 'pill-yellow',
  p3_low: 'pill-gray',
};
const statusPillClass: Record<DefectStatus, string> = {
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
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_defect(id);
        setItem(data);
        setEditForm({
          title: data.title,
          description: data.description,
          severity: data.severity,
          status: data.status,
          assigned_to: data.assigned_to,
          resolution_notes: data.resolution_notes,
          steps_to_reproduce: data.steps_to_reproduce,
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_defect(id, editForm);
      setItem(updated);
      setShowEdit(false);
      setToast('Defect updated');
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
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!item) return <div className="empty-state"><p>Defect not found</p></div>;
  return (
    <div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
      </div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">{item.defect_number}: {item.title}</span>
          <span className={`pill ${statusPillClass[item.status]}`}>{item.status.replace(/_/g, ' ')}</span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Severity</div>
              <div className="detail-value"><span className={`pill ${severityPillClass[item.severity]}`}>{item.severity.replace(/_/g, ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Component</div>
              <div className="detail-value">{item.component_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assigned To</div>
              <div className="detail-value">{item.assigned_to || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleDateString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(item.updated_at).toLocaleDateString()}</div>
            </div>
          </div>
          {item.description && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description}</div>
            </div>
          )}
          {item.steps_to_reproduce && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Steps to Reproduce</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.steps_to_reproduce}</div>
            </div>
          )}
          {item.resolution_notes && (
            <div style={{ marginTop: '1rem' }}>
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
              <span className="modal-title">Edit Defect</span>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as DefectSeverity })}>
                  {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DefectStatus })}>
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Steps to Reproduce</label>
                <textarea className="form-textarea" value={editForm.steps_to_reproduce || ''} onChange={(e) => setEditForm({ ...editForm, steps_to_reproduce: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}