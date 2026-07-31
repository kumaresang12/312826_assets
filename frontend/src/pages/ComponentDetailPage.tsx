import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component, list_team_members } from '../api-client';
import type { Component, ComponentUpdate, TeamMember, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<Component | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [comp, team] = await Promise.all([get_component(id), list_team_members({ page_size: 100 })]);
      setComponent(comp);
      setTeamMembers(team.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleEdit = () => {
    if (!component) return;
    setEditForm({
      name: component.name,
      description: component.description || '',
      angular_path: component.angular_path,
      react_path: component.react_path || '',
      status: component.status,
      priority: component.priority,
      phase: component.phase,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours ?? undefined,
      assigned_to_id: component.assigned_to_id || '',
      test_coverage: component.test_coverage ?? undefined,
      lighthouse_score: component.lighthouse_score ?? undefined,
      notes: component.notes || '',
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setShowEdit(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      navigate('/components');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getProgressColor = (val: number | null) => {
    if (val === null) return 'progress-gray';
    if (val < 50) return 'progress-red';
    if (val < 80) return 'progress-yellow';
    return 'progress-green';
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!component) return <div className="empty-state"><p>Component not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{component.name}</h1>
          <span className={`pill pill-${component.status}`}>{component.status.replace('_', ' ')}</span>
          <span className={`pill pill-${component.priority}`}>{component.priority}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header">General Information</div>
          <div className="card-body">
            <div className="detail-row">
              <span className="detail-label">Description</span>
              <span className="detail-value">{component.description || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Angular Path</span>
              <span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{component.angular_path}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">React Path</span>
              <span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{component.react_path || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Phase</span>
              <span className="detail-value">Phase {component.phase}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Assigned To</span>
              <span className="detail-value">{component.assigned_to_name || 'Unassigned'}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Time Tracking</div>
          <div className="card-body">
            <div className="detail-row">
              <span className="detail-label">Estimated Hours</span>
              <span className="detail-value">{component.estimated_hours}h</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Actual Hours</span>
              <span className="detail-value">{component.actual_hours !== null ? `${component.actual_hours}h` : '-'}</span>
            </div>
            {component.actual_hours !== null && component.estimated_hours > 0 && (
              <div className="detail-row">
                <span className="detail-label">Variance</span>
                <span className="detail-value" style={{ color: component.actual_hours > component.estimated_hours ? 'var(--error)' : 'var(--success)' }}>
                  {component.actual_hours > component.estimated_hours ? '+' : ''}{(component.actual_hours - component.estimated_hours).toFixed(1)}h
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Quality Metrics</div>
          <div className="card-body">
            <div className="detail-row">
              <span className="detail-label">Test Coverage</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {component.test_coverage !== null ? (
                  <>
                    <div className="progress-bar" style={{ width: '100px' }}>
                      <div className={`progress-fill ${getProgressColor(component.test_coverage)}`} style={{ width: `${component.test_coverage}%` }} />
                    </div>
                    <span>{component.test_coverage.toFixed(0)}%</span>
                  </>
                ) : '-'}
              </div>
            </div>
            <div className="detail-row">
              <span className="detail-label">Lighthouse Score</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {component.lighthouse_score !== null ? (
                  <>
                    <div className="progress-bar" style={{ width: '100px' }}>
                      <div className={`progress-fill ${getProgressColor(component.lighthouse_score)}`} style={{ width: `${component.lighthouse_score}%` }} />
                    </div>
                    <span>{component.lighthouse_score}</span>
                  </>
                ) : '-'}
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Notes</div>
          <div className="card-body">
            <p style={{ whiteSpace: 'pre-wrap' }}>{component.notes || 'No notes'}</p>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-header">Timestamps</div>
        <div className="card-body">
          <div className="detail-row">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(component.created_at).toLocaleString()}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Updated</span>
            <span className="detail-value">{new Date(component.updated_at).toLocaleString()}</span>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input type="text" className="form-input" value={editForm.angular_path || ''} onChange={e => setEditForm({ ...editForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input type="text" className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm({ ...editForm, react_path: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phase</label>
                  <select className="form-select" value={editForm.phase ?? ''} onChange={e => setEditForm({ ...editForm, phase: parseInt(e.target.value) })}>
                    {[0, 1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" min="0" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm({ ...editForm, estimated_hours: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" min="0" value={editForm.actual_hours ?? ''} onChange={e => setEditForm({ ...editForm, actual_hours: parseFloat(e.target.value) || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-select" value={editForm.assigned_to_id || ''} onChange={e => setEditForm({ ...editForm, assigned_to_id: e.target.value || undefined })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={editForm.test_coverage ?? ''} onChange={e => setEditForm({ ...editForm, test_coverage: parseFloat(e.target.value) || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lighthouse Score</label>
                  <input type="number" className="form-input" min="0" max="100" value={editForm.lighthouse_score ?? ''} onChange={e => setEditForm({ ...editForm, lighthouse_score: parseInt(e.target.value) || undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}