import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_defect, update_defect } from '../api-client';
import type { DefectResponse, DefectUpdate, DefectSeverity, DefectStatus } from '../types';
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
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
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
    setEditForm({ title: defect.title, description: defect.description, severity: defect.severity, status: defect.status, affected_component: defect.affected_component, assigned_to: defect.assigned_to, resolution_notes: defect.resolution_notes });
    setShowEditModal(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_defect(id, editForm);
      setShowEditModal(false);
      setToast('Defect updated');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const getSeverityPillClass = (severity: string) => {
    switch (severity) {
      case 'P0': return 'pill pill-red';
      case 'P1': return 'pill pill-orange';
      case 'P2': return 'pill pill-yellow';
      case 'P3': return 'pill pill-gray';
      default: return 'pill pill-gray';
    }
  };

  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'open': return 'pill pill-red';
      case 'in_progress': return 'pill pill-blue';
      case 'resolved': return 'pill pill-green';
      case 'closed': return 'pill pill-gray';
      default: return 'pill pill-gray';
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ padding: '2rem', color: 'var(--color-danger)' }}>Error: {error}</div>;
  if (!defect) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/defects')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{defect.defect_number}: {defect.title}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Severity</div>
            <div className="detail-value"><span className={getSeverityPillClass(defect.severity)}>{defect.severity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={getStatusPillClass(defect.status)}>{defect.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value"><span className="link" onClick={() => navigate(`/waves/${defect.wave_id}`)}>{defect.wave_name}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Affected Component</div>
            <div className="detail-value">{defect.affected_component || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{defect.assigned_to || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(defect.created_at).toLocaleString()}</div>
          </div>
        </div>
        <div style={{ marginTop: '1rem' }}>
          <div className="detail-label">Description</div>
          <p style={{ marginTop: '0.5rem' }}>{defect.description || 'No description provided.'}</p>
        </div>
        {defect.resolution_notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Resolution Notes</div>
            <p style={{ marginTop: '0.5rem' }}>{defect.resolution_notes}</p>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" required value={editForm.title ?? ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={editForm.severity ?? ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as DefectSeverity })}>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status ?? ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Affected Component</label>
                  <input className="form-input" value={editForm.affected_component ?? ''} onChange={(e) => setEditForm({ ...editForm, affected_component: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input className="form-input" value={editForm.assigned_to ?? ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea className="form-textarea" value={editForm.resolution_notes ?? ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}