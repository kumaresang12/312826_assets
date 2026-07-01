import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, get_projects, get_team_members } from '../api-client';
import type { TaskResponse, TaskUpdate, ProjectResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [t, p, m] = await Promise.all([get_task(id), get_projects({ page_size: 100 }), get_team_members({ page_size: 100 })]);
        setTask(t);
        setProjects(p.items);
        setMembers(m.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!task) return;
    setForm({ title: task.title, description: task.description || '', assignee_id: task.assignee_id, status: task.status, priority: task.priority, due_date: task.due_date });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_task(id, form);
      setTask(updated);
      setToast('Task updated');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">{error}</div>;
  if (!task) return <div className="empty-state">Task not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>{task.task_number}</div>
          <h1 className={`detail-title ${task.is_overdue ? 'overdue' : ''}`}>{task.title}</h1>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
            <span className={`pill pill-${task.priority}`}>{task.priority}</span>
            {task.is_overdue && <span className="pill pill-urgent">Overdue</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-section" style={{ marginBottom: '1rem' }}>
          <div className="detail-label">Description</div>
          <div className="detail-value">{task.description || 'No description provided'}</div>
        </div>
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Project</div>
            <div className="detail-value" style={{ cursor: 'pointer', color: 'var(--accent-primary)' }} onClick={() => navigate(`/projects/${task.project_id}`)}>{task.project_name}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee_name || 'Unassigned'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Due Date</div>
            <div className={`detail-value ${task.is_overdue ? 'overdue' : ''}`}>{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(task.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" value={form.title || ''} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                <option value="">Unassigned</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || ''} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskUpdate['status'] }))}>
                {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={form.priority || ''} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TaskUpdate['priority'] }))}>
                {TASK_PRIORITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}