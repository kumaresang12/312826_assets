import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_incident, update_incident, list_components } from '../api-client';
import type { IncidentResponse, IncidentUpdate, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<IncidentResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<IncidentUpdate>({});

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_incident(id);
      setIncident(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComponents();
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!incident) return;
    setForm({
      title: incident.title,
      description: incident.description || '',
      component_id: incident.component_id || undefined,
      severity: incident.severity,
      status: incident.status,
      assigned_to: incident.assigned_to || '',
      resolution_notes: incident.resolution_notes || '',
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_incident(id, form);
      setShowModal(false);
      setToast('Incident updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!incident) return <div className="error">Incident not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>{incident.incident_number}</span>
            <h1 className="detail-title">{incident.title}</h1>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <span className={`pill pill-${incident.severity}`}>{incident.severity}</span>
            <span className={`pill pill-${incident.status}`}>{incident.status}</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{incident.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Component</div>
            <div className="detail-value">{incident.component_name || '-'}</div>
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
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(incident.updated_at).toLocaleString()}</div>
          </div>
          {incident.resolution_notes && (
            <div className="detail-item" style={{ gridColumn: 'span 2' }}>
              <div className="detail-label">Resolution Notes</div>
              <div className="detail-value">{incident.resolution_notes}</div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Incident</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentUpdate['severity'] })}>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as IncidentUpdate['status'] })}>
                  {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}