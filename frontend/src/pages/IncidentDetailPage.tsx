import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_incident, update_incident, list_team_members, list_components } from '../api-client';
import type { Incident, IncidentUpdate, TeamMember, Component, IncidentSeverity, IncidentStatus } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<IncidentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [inc, team, comp] = await Promise.all([get_incident(id), list_team_members({ page_size: 100 }), list_components({ page_size: 100 })]);
        setIncident(inc);
        setTeamMembers(team.items);
        setComponents(comp.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!incident) return;
    setForm({
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      status: incident.status,
      component_id: incident.component_id,
      reported_by_id: incident.reported_by_id,
      assigned_to_id: incident.assigned_to_id,
      root_cause: incident.root_cause,
      resolution: incident.resolution,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_incident(id, form);
      setIncident(updated);
      setModalOpen(false);
      showToast('Incident updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading incident...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!incident) return null;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{incident.incident_number}: {incident.title}</h1>
          <div style={{ marginTop: '0.5rem' }}>
            <span className={`pill pill-${incident.severity.toLowerCase()}`}>{incident.severity}</span>{' '}
            <span className={`pill pill-${incident.status}`}>{incident.status}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/incidents')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-section">
          <h3 className="detail-section-title">Details</h3>
          <div className="detail-field">
            <div className="detail-field-label">Description</div>
            <div className="detail-field-value">{incident.description}</div>
          </div>
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Related Component</div>
              <div className={`detail-field-value ${!incident.component_name ? 'muted' : ''}`}>{incident.component_name || 'None'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Reported By</div>
              <div className={`detail-field-value ${!incident.reported_by_name ? 'muted' : ''}`}>{incident.reported_by_name || 'Unknown'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Assigned To</div>
              <div className={`detail-field-value ${!incident.assigned_to_name ? 'muted' : ''}`}>{incident.assigned_to_name || 'Unassigned'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Resolved At</div>
              <div className={`detail-field-value ${!incident.resolved_at ? 'muted' : ''}`}>{incident.resolved_at ? new Date(incident.resolved_at).toLocaleString() : 'Not resolved'}</div>
            </div>
          </div>
        </div>
        {(incident.root_cause || incident.resolution) && (
          <div className="detail-section">
            <h3 className="detail-section-title">Analysis</h3>
            {incident.root_cause && (
              <div className="detail-field">
                <div className="detail-field-label">Root Cause</div>
                <div className="detail-field-value">{incident.root_cause}</div>
              </div>
            )}
            {incident.resolution && (
              <div className="detail-field">
                <div className="detail-field-label">Resolution</div>
                <div className="detail-field-value">{incident.resolution}</div>
              </div>
            )}
          </div>
        )}
        <div className="detail-section">
          <h3 className="detail-section-title">Timestamps</h3>
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Created</div>
              <div className="detail-field-value">{new Date(incident.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Updated</div>
              <div className="detail-field-value">{new Date(incident.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Incident</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={form.severity || ''} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentSeverity })}>
                    {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as IncidentStatus })}>
                    {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Related Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || null })}>
                  <option value="">None</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Reported By</label>
                  <select className="form-select" value={form.reported_by_id || ''} onChange={(e) => setForm({ ...form, reported_by_id: e.target.value || null })}>
                    <option value="">Unknown</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-select" value={form.assigned_to_id || ''} onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Root Cause</label>
                <textarea className="form-textarea" value={form.root_cause || ''} onChange={(e) => setForm({ ...form, root_cause: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={form.resolution || ''} onChange={(e) => setForm({ ...form, resolution: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}