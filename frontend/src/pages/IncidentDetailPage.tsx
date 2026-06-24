import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_incident, update_incident } from '../api-client';
import type { IncidentResponse, IncidentUpdate, IncidentSeverity, IncidentStatus } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';

const severityPillClass = (s: IncidentSeverity) => {
  const map: Record<IncidentSeverity, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[s] || 'pill-gray';
};
const statusPillClass = (s: IncidentStatus) => {
  const map: Record<IncidentStatus, string> = { open: 'pill-blue', investigating: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
  return map[s] || 'pill-gray';
};

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<IncidentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<IncidentUpdate>({});

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_incident(id);
        setIncident(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!incident) return;
    setEditForm({
      title: incident.title,
      description: incident.description || '',
      severity: incident.severity,
      status: incident.status,
      assigned_to: incident.assigned_to || '',
      resolution_notes: incident.resolution_notes || ''
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_incident(id, editForm);
      setIncident(updated);
      setShowEdit(false);
      setToast('Incident updated');
    } catch (e) { setToast((e as Error).message); }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!incident) return <div className="error">Incident not found</div>;

  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate('/incidents')}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{incident.incident_number}: {incident.title}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Application</div><div className="detail-value">{incident.application_name}</div></div>
          <div className="detail-item"><div className="detail-label">Severity</div><div className="detail-value"><span className={`pill ${severityPillClass(incident.severity)}`}>{incident.severity}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(incident.status)}`}>{incident.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Reported By</div><div className="detail-value">{incident.reported_by || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{incident.assigned_to || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(incident.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(incident.updated_at).toLocaleString()}</div></div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{incident.description || '-'}</div></div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Resolution Notes</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{incident.resolution_notes || '-'}</div></div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Incident</h2><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Severity</label><select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as IncidentStatus }))}>{INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}