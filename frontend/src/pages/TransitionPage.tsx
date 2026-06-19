import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, delete_task, transition_task_status, get_task_history, list_users } from '../api-client';
import type { TaskResponse, TaskUpdate, TaskHistoryEntry, UserResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [history, setHistory] = useState<TaskHistoryEntry[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showTransition, setShowTransition] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});
  const [transitionForm, setTransitionForm] = useState<{ new_status: Status; comment: string }>({ new_status: 'created', comment: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [t, h, u] = await Promise.all([
          get_task(id),
          get_task_history(id),
          list_users({ page_size: 100 })
        ]);
        setTask(t);
        setHistory(h.items);
        setUsers(u.items);
        setForm({
          title: t.title,
          description: t.description || '',
          priority: t.priority,
          assignee_id: t.assignee_id,
          deadline: t.deadline,
          tags: t.tags,
          effort_hours: t.effort_hours
        });
        setTransitionForm({ new_status: t.status, comment: '' });
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_task(id, form);
      setTask(updated);
      setShowEdit(false);
      setToast('Task updated');
      const h = await get_task_history(id);
      setHistory(h.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleTransition = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await transition_task_status(id, {
        new_status: transitionForm.new_status,
        comment: transitionForm.comment || null
      });
      setTask(updated);
      setShowTransition(false);
      setToast('Status changed');
      const h = await get_task_history(id);
      setHistory(h.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      navigate('/tasks');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusClass = (status: Status) => {
    const map: Record<Status, string> = {
      created: 'pill-gray', backlog: 'pill-blue', in_progress: 'pill-yellow',
      in_review: 'pill-purple', blocked: 'pill-red', completed: 'pill-green',
      archived: 'pill-gray', cancelled: 'pill-gray pill-strikethrough'
    };
    return map[status];
  };
  const getPriorityClass = (p: Priority) => {
    const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return map[p];
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '—';
  if (loading) return <div className="loading">Loading task...</div>;
  if (!task) return <div className="empty-state">Task not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <div className="detail-number">{task.task_number}</div>
          <h1 className="detail-title">{task.title}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={() => setShowTransition(true)}>Transition</button>
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill ${getStatusClass(task.status)}`}>{task.status.replace('_', ' ')}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Priority</div>
            <div className="detail-value">
              <span className={`pill ${getPriorityClass(task.priority)}`}>{task.priority}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee_name || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Deadline</div>
            <div className="detail-value">
              {task.deadline ? formatDate(task.deadline) : '—'}
              {task.is_overdue && <span className="overdue-icon"> ⚠️ Overdue</span>}
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Effort (hours)</div>
            <div className="detail-value">{task.effort_hours ?? '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Tags</div>
            <div className="detail-value">
              <div className="tags-list">
                {task.tags.length ? task.tags.map(t => <span key={t} className="tag">{t}</span>) : '—'}
              </div>
            </div>
          </div>
          <div className="detail-field detail-description">
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDate(task.created_at)}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{formatDate(task.updated_at)}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>History</h3>
        {history.length === 0 ? (
          <div className="empty-state">No history</div>
        ) : (
          <div className="history-list">
            {history.map(h => (
              <div key={h.id} className="history-item">
                <div className="history-time">{formatDate(h.created_at)}</div>
                <div className="history-content">
                  <div className="history-action">{h.action.replace('_', ' ')}</div>
                  {h.field_name && (
                    <div className="history-change">
                      {h.field_name}: {h.old_value || '(none)'} → {h.new_value || '(none)'}
                    </div>
                  )}
                  {h.comment && <div className="history-change">"{h.comment}"</div>}
                  {h.changed_by_name && <div className="history-change">by {h.changed_by_name}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Task</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input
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
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="form-select"
                value={form.priority || 'medium'}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}
              >
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select
                className="form-select"
                value={form.assignee_id || ''}
                onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}
              >
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Deadline</label>
              <input
                className="form-input"
                type="datetime-local"
                value={form.deadline ? form.deadline.slice(0, 16) : ''}
                onChange={e => setForm(f => ({ ...f, deadline: e.target.value ? new Date(e.target.value).toISOString() : null }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tags (comma-separated)</label>
              <input
                className="form-input"
                value={form.tags?.join(', ') || ''}
                onChange={e => setForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Effort (hours)</label>
              <input
                className="form-input"
                type="number"
                min="0"
                step="0.5"
                value={form.effort_hours ?? ''}
                onChange={e => setForm(f => ({ ...f, effort_hours: e.target.value ? Number(e.target.value) : null }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving || !form.title}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showTransition && (
        <div className="modal-overlay" onClick={() => setShowTransition(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Change Status</h3>
              <button className="modal-close" onClick={() => setShowTransition(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">New Status</label>
              <select
                className="form-select"
                value={transitionForm.new_status}
                onChange={e => setTransitionForm(f => ({ ...f, new_status: e.target.value as Status }))}
              >
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Comment (optional)</label>
              <textarea
                className="form-textarea"
                value={transitionForm.comment}
                onChange={e => setTransitionForm(f => ({ ...f, comment: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowTransition(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTransition} disabled={saving}>
                {saving ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}