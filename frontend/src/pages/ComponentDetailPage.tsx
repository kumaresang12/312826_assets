import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_team_members } from '../api-client';
import type { Component, ComponentUpdate, TeamMember } from '../types';
import { PRIORITY_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<Component | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [data, members] = await Promise.all([
          get_component(id),
          list_team_members({ page_size: 100 })
        ]);
        setItem(data);
        setTeamMembers(members.items);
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
    if (!item) return;
    setEditForm({
      name: item.name,
      description: item.description,
      priority: item.priority,
      status: item.status,
      complexity: item.complexity,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours,
      test_coverage: item.test_coverage,
      assigned_to: item.assigned_to
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, editForm);
      setItem(updated);
      setShowEdit(false);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading component...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!item) return null;

  return (
    <div>
      <button className="back-link" onClick={() => navigate('/components')}>← Back to Components</button>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Priority</span>
            <span className="detail-value"><span className={`pill pill-${item.priority.toLowerCase()}`}>{item.priority}</span></span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Status</span>
            <span className="detail-value"><span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span></span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Complexity</span>
            <span className="detail-value">{item.complexity}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Assigned To</span>
            <span className="detail-value">{item.assigned_member_name || '—'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Estimated Hours</span>
            <span className="detail-value">{item.estimated_hours}h</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Actual Hours</span>
            <span className="detail-value">{item.actual_hours !== null ? `${item.actual_hours}h` : '—'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Test Coverage</span>
            <span className="detail-value">{item.test_coverage !== null ? `${item.test_coverage}%` : '—'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(item.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        {item.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <span className="detail-label">Description</span>
            <p style={{ marginTop: '0.5rem' }}>{item.description}</p>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as ComponentUpdate['priority'] }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || ''} onChange={e => setEditForm(f => ({ ...f, complexity: e.target.value as ComponentUpdate['complexity'] }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} min="1" />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} min="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" value={editForm.test_coverage ?? ''} onChange={e => setEditForm(f => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : null }))} min="0" max="100" />
              </div>
              <div className="form-group">
                <label className="form-label">Assign To</label>
                <select className="form-select" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}