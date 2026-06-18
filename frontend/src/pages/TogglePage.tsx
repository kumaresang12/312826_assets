import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import type { MigrationTask, MigrationTaskUpdate } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types';

export default function MigrationTaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<MigrationTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MigrationTaskUpdate>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_migration_task(id);
        setTask(data);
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
    if (!task) return;
    setForm({
      name: task.name,
      description: task.description,
      component_type: task.component_type,
      source_path: task.source_path,
      target_path: task.target_path,
      status: task.status,
      priority: task.priority,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      due_date: task.due_date,
      notes: task.notes
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_migration_task(id, form);
      setTask(updated);
      setModalOpen(false);
      setToast('Task updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(id);
      navigate('/migration-tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const statusPill = (s: string) => {
    const map: Record<string, string> = { pending: 'pill-warning', in_progress: 'pill-info', completed: 'pill-success', blocked: 'pill-error' };
    return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
  };

  const priorityPill = (p: string) => {
    const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-info', high: 'pill-amber', critical: 'pill-error' };
    return <span className={`pill ${map[p] || 'pill-gray'}`}>{p}</span>;
  };

  if (loading) return <div className="loading">Loading task...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!task) return <div className="error-message">Task not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{task.task_number}: {task.name}</h1>
      </div>
      <div className="card" style={{ padding: '24px' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Task Number</div>
            <div className="detail-value">{task.task_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Component Type</div>
            <div className="detail-value"><span className="pill pill-info">{task.component_type}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{statusPill(task.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value">{priorityPill(task.priority)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{task.estimated_hours}h</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{task.actual_hours !== null ? `${task.actual_hours}h` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleString()}</div>
          </div>
        </div>
        {task.description && (
          <div className="detail-item" style={{ marginTop: '16px' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description}</div>
          </div>
        )}
        {task.source_path && (
          <div className="detail-item" style={{ marginTop: '16px' }}>
            <div className="detail-label">Source Path</div>
            <div className="detail-value"><code>{task.source_path}</code></div>
          </div>
        )}
        {task.target_path && (
          <div className="detail-item" style={{ marginTop: '16px' }}>
            <div className="detail-label">Target Path</div>
            <div className="detail-value"><code>{task.target_path}</code></div>
          </div>
        )}
        {task.notes && (
          <div className="detail-item" style={{ marginTop: '16px' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{task.notes}</div>
          </div>
        )}
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/migration-tasks')}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Type</label>
                <select className="form-select" value={form.component_type || ''} onChange={e => setForm({ ...form, component_type: e.target.value as MigrationTaskUpdate['component_type'] })}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Path</label>
                <input className="form-input" value={form.source_path || ''} onChange={e => setForm({ ...form, source_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Path</label>
                <input className="form-input" value={form.target_path || ''} onChange={e => setForm({ ...form, target_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as MigrationTaskUpdate['status'] })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as MigrationTaskUpdate['priority'] })}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.actual_hours ?? ''} onChange={e => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}