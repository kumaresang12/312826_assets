import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, delete_task, list_components } from '../api-client';
import type { Task, TaskUpdate, TaskStatus, Priority, Component } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

const getStatusPillClass = (status: TaskStatus) => {
  const map: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', completed: 'pill-green' };
  return map[status];
};

const getPriorityPillClass = (p: Priority) => {
  const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p];
};

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<Task | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [taskData, compData] = await Promise.all([
        get_task(id),
        list_components({ page_size: 100 }),
      ]);
      setTask(taskData);
      setComponents(compData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const openEditModal = () => {
    if (!task) return;
    setForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      component_id: task.component_id,
      assignee: task.assignee,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      await update_task(id, form);
      setToast('Task updated');
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted');
      navigate('/tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) return <div className="loading">Loading task...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Go Back</button></div>;
  if (!task) return null;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>← Back</button>
          <h1 className="page-title">{task.task_number}: {task.title}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${getStatusPillClass(task.status)}`}>{task.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill ${getPriorityPillClass(task.priority)}`}>{task.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Component</div>
            <div className="detail-value">
              {task.component_name ? (
                <span style={{ color: 'var(--color-primary)', cursor: 'pointer' }} onClick={() => task.component_id && navigate(`/components/${task.component_id}`)}>{task.component_name}</span>
              ) : '-'}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">
              {task.due_date || '-'}
              {task.is_overdue && <span className="overdue-badge" style={{ marginLeft: '0.5rem' }}>⚠ Overdue</span>}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{task.estimated_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{task.actual_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Task Number</div>
            <div className="detail-value">{task.task_number}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description || 'No description'}</div>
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
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                    {TASK_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || null })}>
                  <option value="">No component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input type="text" className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={form.actual_hours ?? ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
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