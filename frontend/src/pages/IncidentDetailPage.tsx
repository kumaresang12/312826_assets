import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_incident, update_incident, list_components } from '../api-client';
import type { Incident, IncidentUpdate, IncidentSeverity, IncidentStatus, Component } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Incident | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<IncidentUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_incident(id);
      setItem(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
    loadComponents();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id || undefined,
      assigned_to: item.assigned_to || '',
      root_cause: item.root_cause || '',
      resolution: item.resolution || '',
      resolved_at: item.resolved_at?.slice(0, 16) || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updateData: IncidentUpdate = {
        ...form,
        resolved_at: form.resolved_at ? new Date(form.resolved_at).toISOString() : undefined
      };
      await update_incident(id, updateData);
      setToast('Incident updated');
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return null;

  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">{item.incident_number}: {item.title}</h1>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Severity</div>
              <div className="detail-value"><span className={`pill pill-${item.severity}`}>{item.severity}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Component</div>
              <div className="detail-value">{item.component_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Reported By</div>
              <div className="detail-value">{item.reported_by}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assigned To</div>
              <div className="detail-value">{item.assigned_to || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Reported At</div>
              <div className="detail-value">{new Date(item.reported_at).toLocaleString()}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description}</div>
            </div>
          </div>

          <div className="section-title">Resolution Details</div>
          <div className="detail-grid">
            <div className="detail-item detail-full">
              <div className="detail-label">Root Cause</div>
              <div className="detail-value">{item.root_cause || '-'}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Resolution</div>
              <div className="detail-value">{item.resolution || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Resolved At</div>
              <div className="detail-value">{item.resolved_at ? new Date(item.resolved_at).toLocaleString() : '-'}</div>
            </div>
          </div>

          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Incident</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={form.severity || 'minor'} onChange={e => setForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>
                  {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'open'} onChange={e => setForm(f => ({ ...f, status: e.target.value as IncidentStatus }))}>
                  {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm(f => ({ ...f, component_id: e.target.value || undefined }))}>
                  <option value="">None</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Root Cause</label>
                <textarea className="form-textarea" value={form.root_cause || ''} onChange={e => setForm(f => ({ ...f, root_cause: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={form.resolution || ''} onChange={e => setForm(f => ({ ...f, resolution: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolved At</label>
                <input type="datetime-local" className="form-input" value={form.resolved_at || ''} onChange={e => setForm(f => ({ ...f, resolved_at: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}