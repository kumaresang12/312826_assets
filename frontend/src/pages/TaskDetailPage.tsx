import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskUpdate } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
const statusPillClass = (s: string) => {
  const map: Record<string, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-purple', done: 'pill-green', blocked: 'pill-red' };
  return map[s] || 'pill-gray';
};
const priorityPillClass = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p] || 'pill-gray';
};
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});
  const loadTask = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_task(id);
      setTask(data);
      setForm({
        title: data.title,
        description: data.description,
        module_id: data.module_id,
        status: data.status,
        priority: data.priority,
        assignee: data.assignee,
        due_date: data.due_date,
        estimated_hours: data.estimated_hours,
        actual_hours: data.actual_hours,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTask();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_task(id, form);
      setTask(updated);
      setShowModal(false);
      setToast('Task updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!id || !task) return;
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(id);
      setToast('Task deleted');
      navigate('/tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading task...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!task) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>← Back</button>
          <h1 className="page-title">{task.task_number}: {task.title}</h1>
          <span className={`pill ${statusPillClass(task.status)}`}>{task.status.replace('_', ' ')}</span>
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Module</div>
            <div className="detail-value">
              <a className="link" onClick={() => navigate(`/modules/${task.module_id}`)}>{task.module_name}</a>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill ${priorityPillClass(task.priority)}`}>{task.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{task.due_date || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Overdue</div>
            <div className="detail-value">{task.is_overdue ? <span className="overdue">Yes</span> : 'No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{task.estimated_hours != null ? task.estimated_hours : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{task.actual_hours != null ? task.actual_hours : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        {task.description && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <p>{task.description}</p>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Title</label>
                <input type="text" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as TaskUpdate['status'] })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskUpdate['priority'] })}>
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Assignee</label>
                <input type="text" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input type="date" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Estimated Hours</label>
                <input type="number" min="0" step="0.5" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label>Actual Hours</label>
                <input type="number" min="0" step="0.5" value={form.actual_hours || ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}