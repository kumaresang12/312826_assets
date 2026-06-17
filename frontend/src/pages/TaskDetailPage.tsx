import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, delete_task, update_task_status, list_team_members, list_projects } from '../api-client';
import { TaskResponse, TaskUpdateRequest, TeamMemberResponse, ProjectResponse, TaskStatus, TaskPriority, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TaskUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [t, tm, pr] = await Promise.all([
          get_task(id),
          list_team_members({ page_size: 100 }),
          list_projects({ page_size: 100 }),
        ]);
        setTask(t);
        setTeamMembers(tm.items);
        setProjects(pr.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEditModal = () => {
    if (!task) return;
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee_id,
      project_id: task.project_id,
      due_date: task.due_date,
      tags: task.tags || [],
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id || !form.title?.trim()) {
      showToast('Title is required', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await update_task(id, form);
      setTask(updated);
      setModalOpen(false);
      showToast('Task updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      showToast('Task deleted', 'success');
      navigate('/tasks');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (status: TaskStatus) => {
    if (!id) return;
    setStatusMenuOpen(false);
    try {
      const updated = await update_task_status(id, status);
      setTask(updated);
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const input = e.currentTarget;
      const value = input.value.trim();
      if (value && !(form.tags || []).includes(value)) {
        setForm(f => ({ ...f, tags: [...(f.tags || []), value] }));
      }
      input.value = '';
    }
  };
  const removeTag = (tag: string) => {
    setForm(f => ({ ...f, tags: (f.tags || []).filter(t => t !== tag) }));
  };
  if (loading) {
    return (
      <div className="detail-page">
        <div className="skeleton" style={{ height: 32, width: 120, marginBottom: 20 }} />
        <div className="card detail-card">
          <div className="skeleton" style={{ height: 32, width: '60%', marginBottom: 16 }} />
          <div className="skeleton" style={{ height: 20, width: '40%', marginBottom: 24 }} />
          <div className="skeleton" style={{ height: 100, marginBottom: 16 }} />
        </div>
      </div>
    );
  }
  if (error || !task) {
    return (
      <div className="detail-page">
        <a className="back-link" onClick={() => navigate(-1)}>← Back</a>
        <div className="card detail-card">
          <div className="empty-state">
            <div className="empty-icon">❌</div>
            <div className="empty-title">Task not found</div>
            <div className="empty-text">{error || 'The requested task does not exist'}</div>
            <button className="btn btn-primary" onClick={() => navigate('/tasks')}>Go to Tasks</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="detail-page">
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <a className="back-link" onClick={() => navigate(-1)} style={{ cursor: 'pointer' }}>← Back to Tasks</a>
      <div className="card detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{task.title}</h1>
            <div className="detail-number">{task.task_number}</div>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="detail-meta">
          <div className="meta-item">
            <div className="meta-label">Status</div>
            <div className="meta-value status-dropdown">
              <button
                className={`pill pill-${task.status}`}
                onClick={() => setStatusMenuOpen(!statusMenuOpen)}
              >
                {task.status.replace('_', ' ')}
              </button>
              {statusMenuOpen && (
                <div className="status-menu">
                  {TASK_STATUS_OPTIONS.map(s => (
                    <button key={s} className="status-option" onClick={() => handleStatusChange(s)}>
                      {s.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Priority</div>
            <div className="meta-value">
              <span className={`pill pill-${task.priority}`}>{task.priority}</span>
            </div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Assignee</div>
            <div className="meta-value">
              {task.assignee_name ? (
                <div className="assignee-cell">
                  <span className="avatar">{task.assignee_name.charAt(0).toUpperCase()}</span>
                  <span>{task.assignee_name}</span>
                </div>
              ) : (
                <span className="text-muted">Unassigned</span>
              )}
            </div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Project</div>
            <div className="meta-value">{task.project_name || <span className="text-muted">—</span>}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Due Date</div>
            <div className="meta-value">
              {task.due_date ? (
                <span className={task.is_overdue ? 'text-overdue' : ''}>{task.due_date}</span>
              ) : (
                <span className="text-muted">—</span>
              )}
            </div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Created</div>
            <div className="meta-value">{new Date(task.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        {(task.tags || []).length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div className="meta-label" style={{ marginBottom: 8 }}>Tags</div>
            <div className="tags-cell">
              {task.tags.map(t => <span key={t} className="tag">{t}</span>)}
            </div>
          </div>
        )}
        {task.description && (
          <div className="detail-description">
            <h3>Description</h3>
            <p>{task.description}</p>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title || ''}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'todo'}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}
                  >
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority || 'medium'}
                    onChange={e => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
                  >
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-select"
                    value={form.assignee_id || ''}
                    onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select
                    className="form-select"
                    value={form.project_id || ''}
                    onChange={e => setForm(f => ({ ...f, project_id: e.target.value || null }))}
                  >
                    <option value="">No project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <div className="tag-input-wrapper">
                  {(form.tags || []).map(t => (
                    <span key={t} className="tag-chip">
                      {t}
                      <button type="button" className="tag-chip-remove" onClick={() => removeTag(t)}>×</button>
                    </span>
                  ))}
                  <input
                    type="text"
                    className="tag-input"
                    placeholder="Type and press Enter"
                    onKeyDown={handleTagInput}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : 'Update Task'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}