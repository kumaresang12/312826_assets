import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentUpdate, TeamMemberResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ComponentResponse | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_component(id);
      setItem(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
    loadTeamMembers();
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
      name: item.name,
      description: item.description,
      angular_path: item.angular_path,
      react_path: item.react_path,
      phase: item.phase,
      status: item.status,
      complexity: item.complexity,
      story_points: item.story_points,
      assignee_id: item.assignee_id,
      due_date: item.due_date,
      notes: item.notes,
      test_coverage: item.test_coverage
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      await update_component(id, form);
      setToast('Component updated');
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      navigate('/components');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!item) return <div className="empty-state"><div className="empty-icon">❌</div>Component not found</div>;

  const statusClass = (s: string) => {
    const map: Record<string, string> = { pending: 'gray', in_progress: 'blue', testing: 'yellow', completed: 'green', blocked: 'red' };
    return `pill pill-${map[s] || 'gray'}`;
  };

  const complexityClass = (c: string) => {
    const map: Record<string, string> = { low: 'green', medium: 'yellow', high: 'orange', critical: 'red' };
    return `pill pill-${map[c] || 'gray'}`;
  };

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/components')}>← Back to Components</a>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={statusClass(item.status)}>{item.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value">{item.phase.replace('_', ' ').toUpperCase()}</div></div>
            <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value"><span className={complexityClass(item.complexity)}>{item.complexity}</span></div></div>
            <div className="detail-item"><div className="detail-label">Story Points</div><div className="detail-value">{item.story_points}</div></div>
            <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{item.assignee_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Due Date</div><div className={`detail-value ${item.is_overdue ? 'overdue' : ''}`}>{item.due_date || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Test Coverage</div><div className="detail-value">{item.test_coverage !== null ? `${item.test_coverage}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Overdue</div><div className="detail-value">{item.is_overdue ? '⚠️ Yes' : 'No'}</div></div>
            <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{item.angular_path}</div></div>
            <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{item.react_path || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}><div className="detail-label">Notes</div><div className="detail-value">{item.notes || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Component</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase || ''} onChange={e => setForm(f => ({ ...f, phase: e.target.value as ComponentUpdate['phase'] }))}>
                  {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ').toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as ComponentUpdate['complexity'] }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Story Points</label>
                <input className="form-input" type="number" min="1" max="100" value={form.story_points || ''} onChange={e => setForm(f => ({ ...f, story_points: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.test_coverage ?? ''} onChange={e => setForm(f => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}