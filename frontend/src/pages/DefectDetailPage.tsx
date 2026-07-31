import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect, list_modules } from '../api-client';
import type { DefectResponse, DefectUpdate, ModuleResponse, DefectSeverity, DefectStatus } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

export default function DefectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [defect, setDefect] = useState<DefectResponse | null>(null);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  const loadDefect = async () => {
    if (!id) return;
    try {
      const data = await get_defect(id);
      setDefect(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadDefect();
    loadModules();
  }, [id]);

  const openEdit = () => {
    if (!defect) return;
    setEditForm({
      title: defect.title,
      description: defect.description || '',
      severity: defect.severity,
      status: defect.status,
      module_id: defect.module_id,
      resolution_notes: defect.resolution_notes || '',
    });
    setEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_defect(id, editForm);
      setDefect(updated);
      setEditModal(false);
      setToast('Defect updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const getSeverityPillClass = (severity: DefectSeverity) => {
    switch (severity) {
      case 'p0': return 'pill-red';
      case 'p1': return 'pill-orange';
      case 'p2': return 'pill-yellow';
      case 'p3': return 'pill-gray';
      default: return 'pill-gray';
    }
  };

  const getStatusPillClass = (status: DefectStatus) => {
    switch (status) {
      case 'open': return 'pill-red';
      case 'in_progress': return 'pill-blue';
      case 'resolved': return 'pill-green';
      case 'closed': return 'pill-gray';
      default: return 'pill-gray';
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!defect) return <div className="error-message">Defect not found</div>;

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/defects')} style={{ cursor: 'pointer' }}>← Back to Defects</a>
      <div className="page-header">
        <h1 className="page-title">{defect.defect_number}: {defect.title}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit Defect</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Severity</div>
            <div className="detail-value"><span className={`pill ${getSeverityPillClass(defect.severity)}`}>{defect.severity.toUpperCase()}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${getStatusPillClass(defect.status)}`}>{defect.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Module</div>
            <div className="detail-value">{defect.module_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Reported By</div>
            <div className="detail-value">{defect.reported_by || '-'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{defect.description || 'No description'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Resolution Notes</div>
            <div className="detail-value">{defect.resolution_notes || 'No resolution notes'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(defect.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(defect.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={editForm.severity || 'p2'} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as DefectSeverity }))}>
                  {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || 'open'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DefectStatus }))}>
                  {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={editForm.module_id || ''} onChange={e => setEditForm(f => ({ ...f, module_id: e.target.value }))}>
                  <option value="">Select module...</option>
                  {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}