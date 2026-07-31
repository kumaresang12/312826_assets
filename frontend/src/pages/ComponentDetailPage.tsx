import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_team_members } from '../api-client';
import type { Component, ComponentUpdate, TeamMember, ComponentStatus, ComponentPriority } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_PRIORITY_OPTIONS } from '../types';
const PHASE_OPTIONS = [2, 3, 4, 5];
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [comp, team] = await Promise.all([get_component(id), list_team_members({ page_size: 100 })]);
        setComponent(comp);
        setTeamMembers(team.items);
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
    if (!component) return;
    setForm({
      name: component.name,
      description: component.description,
      angular_path: component.angular_path,
      react_path: component.react_path,
      status: component.status,
      priority: component.priority,
      phase: component.phase,
      complexity_score: component.complexity_score,
      test_coverage: component.test_coverage,
      assigned_to_id: component.assigned_to_id,
      notes: component.notes,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, form);
      setComponent(updated);
      setModalOpen(false);
      showToast('Component updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading component...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!component) return null;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{component.name}</h1>
          <div style={{ marginTop: '0.5rem' }}>
            <span className={`pill pill-${component.status}`}>{component.status.replace('_', ' ')}</span>{' '}
            <span className={`pill pill-${component.priority}`}>{component.priority}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/components')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-section">
          <h3 className="detail-section-title">Details</h3>
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Description</div>
              <div className={`detail-field-value ${!component.description ? 'muted' : ''}`}>{component.description || 'No description'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Phase</div>
              <div className="detail-field-value">Phase {component.phase}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Angular Path</div>
              <div className="detail-field-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{component.angular_path}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">React Path</div>
              <div className={`detail-field-value ${!component.react_path ? 'muted' : ''}`} style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{component.react_path || 'Not set'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Complexity Score</div>
              <div className="detail-field-value">{component.complexity_score}/10</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Test Coverage</div>
              <div className="detail-field-value">{component.test_coverage !== null ? `${component.test_coverage}%` : 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Assigned To</div>
              <div className={`detail-field-value ${!component.assigned_to_name ? 'muted' : ''}`}>{component.assigned_to_name || 'Unassigned'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Migrated At</div>
              <div className={`detail-field-value ${!component.migrated_at ? 'muted' : ''}`}>{component.migrated_at ? new Date(component.migrated_at).toLocaleString() : 'Not migrated'}</div>
            </div>
          </div>
        </div>
        {component.notes && (
          <div className="detail-section">
            <h3 className="detail-section-title">Notes</h3>
            <div className="detail-field-value">{component.notes}</div>
          </div>
        )}
        <div className="detail-section">
          <h3 className="detail-section-title">Timestamps</h3>
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Created</div>
              <div className="detail-field-value">{new Date(component.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Updated</div>
              <div className="detail-field-value">{new Date(component.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value || null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as ComponentPriority })}>
                    {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={form.phase || ''} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {PHASE_OPTIONS.map((p) => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity Score</label>
                  <input type="number" className="form-input" min={1} max={10} value={form.complexity_score || ''} onChange={(e) => setForm({ ...form, complexity_score: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : null })} />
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
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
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