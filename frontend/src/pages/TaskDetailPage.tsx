import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, list_components } from '../api-client';
import type { TaskResponse, TaskUpdate, TaskStatus, TaskPriority, ComponentResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

const statusColors: Record<TaskStatus, string> = {
  todo: 'pill-gray',
  in_progress: 'pill-blue',
  review: 'pill-yellow',
  done: 'pill-green',
};

const priorityColors: Record<TaskPriority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red',
};

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});
  const [tagsInput, setTagsInput] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_task(id);
        setTask(data);
        setForm({
          title: data.title,
          description: data.description || '',
          component_id: data.component_id,
          status: data.status,
          priority: data.priority,
          assignee: data.assignee || '',
          estimated_hours: data.estimated_hours || undefined,
          due_date: data.due_date || '',
          tags: data.tags || [],
        });
        setTagsInput((data.tags || []).join(', '));
        const compRes = await list_components({ page_size: 100 });
        setComponents(compRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSubmit = async () => {
    if (!id) return;
    const tags = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
    try {
      const updated = await update_task(id, { ...form, tags });
      setTask(updated);
      setModalOpen(false);
      setToast('Task updated');
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!task) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{task.task_number}: {task.title}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Component</div>
            <div className="detail-value">
              <span className="link" onClick={() => navigate(`/components/${task.component_id}`)}>{task.component_name}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusColors[task.status]}`}>{task.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill ${priorityColors[task.priority]}`}>{task.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{task.estimated_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">
              {task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}
              {task.is_overdue && <span className="badge badge-overdue" style={{ marginLeft: '0.5rem' }}>OVERDUE</span>}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tags</div>
            <div className="detail-value">{task.tags?.length ? task.tags.join(', ') : '-'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description || '-'}</div>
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
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Task</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value })}>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tags (comma-separated)</label>
                <input className="form-input" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} />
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