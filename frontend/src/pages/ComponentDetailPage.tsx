import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentUpdate, TeamMemberResponse, ComponentStatus, ComponentPriority } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_PRIORITY_OPTIONS } from '../types';
const ComponentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [data, team] = await Promise.all([get_component(id), list_team_members({ page_size: 100 })]);
        setComponent(data);
        setTeamMembers(team.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openEdit = () => {
    if (!component) return;
    setForm({ name: component.name, description: component.description, react_path: component.react_path, phase: component.phase, priority: component.priority, status: component.status, estimated_hours: component.estimated_hours, actual_hours: component.actual_hours, assigned_to: component.assigned_to, due_date: component.due_date, test_coverage: component.test_coverage, notes: component.notes });
    setModalOpen(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, form);
      setComponent(updated);
      setModalOpen(false);
      showToast('Component updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      navigate('/components');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ComponentStatus) => {
    const map: Record<ComponentStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
    return map[status] || 'pill-gray';
  };
  const getPriorityPill = (priority: ComponentPriority) => {
    const map: Record<ComponentPriority, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
    return map[priority] || 'pill-gray';
  };
  if (loading) return <div className="loading">Loading component...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!component) return <div className="error-message">Component not found</div>;
  return (
    <div className="detail-page">
      <button className="btn btn-secondary" onClick={() => navigate('/components')} style={{ marginBottom: '1rem' }}>← Back to Components</button>
      <div className="detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{component.name}</h1>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <span className={`pill ${getStatusPill(component.status)}`}>{component.status.replace('_', ' ')}</span>
              <span className={`pill ${getPriorityPill(component.priority)}`}>{component.priority}</span>
              {component.is_overdue && <span className="badge-overdue">Overdue</span>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><label>Phase</label><span>Phase {component.phase}</span></div>
          <div className="detail-item"><label>Angular Path</label><span>{component.angular_path}</span></div>
          <div className="detail-item"><label>React Path</label><span>{component.react_path || '—'}</span></div>
          <div className="detail-item"><label>Assigned To</label><span>{component.assigned_to_name || 'Unassigned'}</span></div>
          <div className="detail-item"><label>Due Date</label><span>{component.due_date ? new Date(component.due_date).toLocaleDateString() : '—'}</span></div>
          <div className="detail-item"><label>Test Coverage</label><span>{component.test_coverage?.toFixed(1)}%</span></div>
          <div className="detail-item"><label>Estimated Hours</label><span>{component.estimated_hours || '—'}</span></div>
          <div className="detail-item"><label>Actual Hours</label><span>{component.actual_hours || '—'}</span></div>
          <div className="detail-item"><label>Created</label><span>{new Date(component.created_at).toLocaleString()}</span></div>
          <div className="detail-item"><label>Updated</label><span>{new Date(component.updated_at).toLocaleString()}</span></div>
        </div>
        {component.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 500, color: 'var(--gray-500)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Description</label>
            <p style={{ color: 'var(--gray-700)' }}>{component.description}</p>
          </div>
        )}
        {component.notes && (
          <div style={{ marginTop: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 500, color: 'var(--gray-500)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Notes</label>
            <p style={{ color: 'var(--gray-700)' }}>{component.notes}</p>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>React Path</label>
                <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phase</label>
                  <select className="form-select" value={form.phase ?? 0} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {[0, 1, 2, 3, 4].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select className="form-select" value={form.priority || 'medium'} onChange={(e) => setForm({ ...form, priority: e.target.value as ComponentPriority })}>
                    {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assigned To</label>
                  <select className="form-select" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Estimated Hours</label>
                  <input type="number" className="form-input" min="0" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label>Actual Hours</label>
                  <input type="number" className="form-input" min="0" value={form.actual_hours || ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label>Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.test_coverage || ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default ComponentDetailPage;