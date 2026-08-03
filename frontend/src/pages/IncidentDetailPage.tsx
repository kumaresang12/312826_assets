import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_incident, update_incident, list_modules } from '../api-client';
import type { IncidentResponse, IncidentUpdate, IncidentSeverity, IncidentStatus, ModuleResponse } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<IncidentResponse | null>(null);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [incidentData, modulesData] = await Promise.all([get_incident(id), list_modules({ page_size: 100 })]);
        setIncident(incidentData);
        setModules(modulesData.items);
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
    if (!incident) return;
    setEditForm({
      title: incident.title,
      description: incident.description || '',
      severity: incident.severity,
      status: incident.status,
      module_id: incident.module_id || '',
      assigned_to: incident.assigned_to || '',
      resolution_notes: incident.resolution_notes || '',
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_incident(id, editForm);
      setIncident(updated);
      setShowEdit(false);
      setToast('Incident updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!incident) return null;
  return (
    <div className="detail-page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate('/incidents')}>← Back</button>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card detail-card">
        <div className="detail-header">
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>{incident.incident_number}</div>
            <h1 className="detail-title">{incident.title}</h1>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <span className={`pill pill-${incident.severity}`}>{incident.severity.toUpperCase()}</span>
              <span className={`pill pill-${incident.status}`}>{incident.status.replace('_', ' ')}</span>
            </div>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{incident.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Module</div>
            <div className="detail-value">{incident.module_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Reported By</div>
            <div className="detail-value">{incident.reported_by || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{incident.assigned_to || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Reported At</div>
            <div className="detail-value">{new Date(incident.reported_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Resolved At</div>
            <div className="detail-value">{incident.resolved_at ? new Date(incident.resolved_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Resolution Notes</div>
            <div className="detail-value">{incident.resolution_notes || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(incident.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(incident.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Incident</h2>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as IncidentSeverity })}>
                  {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as IncidentStatus })}>
                  {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Module</label>
                <select className="form-select" value={editForm.module_id || ''} onChange={(e) => setEditForm({ ...editForm, module_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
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