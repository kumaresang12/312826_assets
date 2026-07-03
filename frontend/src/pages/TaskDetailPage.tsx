import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, delete_task, list_projects, list_team_members } from '../api-client';
import type { TaskResponse, TaskUpdate, ProjectResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [t, p, m] = await Promise.all([get_task(id), list_projects({ page_size: 100 }), list_team_members({ page_size: 100 })]);
        setTask(t);
        setProjects(p.items);
        setTeamMembers(m.items);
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
    setForm({ title: task.title, description: task.description || '', project_id: task.project_id, assignee_id: task.assignee_id, status: task.status, priority: task.priority, due_date: task.due_date });
    setShowEditModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_task(id, form);
      setTask(updated);
      setShowEditModal(false);
      setToast('Task updated!');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !task) return;
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(id);
      setToast('Task deleted!');
      navigate('/tasks');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!task) return <div className="empty-state"><p>Task not found</p></div>;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{task.task_number}: {task.title}</h1>
          <span className={`pill pill-${task.status}`}>{task.status}</span>
          <span className={`pill pill-${task.priority}`} style={{ marginLeft: '0.5rem' }}>{task.priority}</span>
          {task.is_overdue && <span className="pill pill-danger" style={{ marginLeft: '0.5rem' }}>Overdue</span>}
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{task.description || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Project</div>
              <div className="detail-value">
                <span className="link" onClick={() => navigate(`/projects/${task.project_id}`)}>{task.project_name}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assignee</div>
              <div className="detail-value">{task.assignee_name || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Due Date</div>
              <div className="detail-value">{task.due_date || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(task.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Task</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select className="form-select" value={form.project_id || ''} onChange={(e) => setForm({ ...form, project_id: e.target.value })} required>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as TaskUpdate['status'] })}>
                    {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskUpdate['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}