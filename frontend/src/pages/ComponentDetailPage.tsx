import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, delete_component, list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import type { ComponentResponse, ComponentUpdate, MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams } from '../types';
import { COMPONENT_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS, TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', completed: 'pill-green' };
const priorityColors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
const typeColors: Record<string, string> = { atom: 'pill-pink', molecule: 'pill-orange', organism: 'pill-blue', page: 'pill-green' };
const taskStatusColors: Record<string, string> = { todo: 'pill-gray', in_progress: 'pill-blue', blocked: 'pill-red', done: 'pill-green' };
const taskTypeColors: Record<string, string> = { conversion: 'pill-purple', testing: 'pill-cyan', documentation: 'pill-teal', review: 'pill-indigo' };

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [editTask, setEditTask] = useState<MigrationTaskResponse | null>(null);
  const [compForm, setCompForm] = useState<ComponentUpdate>({});
  const [taskForm, setTaskForm] = useState<MigrationTaskCreate>({ title: '', component_id: '', task_type: 'conversion', status: 'todo' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [comp, taskRes] = await Promise.all([
          get_component(id),
          list_migration_tasks({ component_id: id } as MigrationTaskListParams),
        ]);
        setComponent(comp);
        setTasks(taskRes.items);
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

  const openEditComponent = () => {
    if (!component) return;
    setCompForm({
      name: component.name,
      component_type: component.component_type,
      angular_path: component.angular_path,
      react_path: component.react_path,
      description: component.description,
      priority: component.priority,
      migration_status: component.migration_status,
      has_rxjs: component.has_rxjs,
      has_ngrx: component.has_ngrx,
      complexity_score: component.complexity_score,
    });
    setEditModal(true);
  };

  const handleUpdateComponent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, compForm);
      setComponent(updated);
      setEditModal(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteComponent = async () => {
    if (!id || !window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      navigate('/components');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openCreateTask = () => {
    setEditTask(null);
    setTaskForm({ title: '', component_id: id!, task_type: 'conversion', status: 'todo', description: '', estimated_hours: null, actual_hours: null, assignee: '', notes: '' });
    setTaskModal(true);
  };

  const openEditTask = (task: MigrationTaskResponse) => {
    setEditTask(task);
    setTaskForm({
      title: task.title,
      component_id: task.component_id,
      task_type: task.task_type,
      status: task.status,
      description: task.description,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      assignee: task.assignee,
      notes: task.notes,
    });
    setTaskModal(true);
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editTask) {
        const { component_id, ...updateData } = taskForm;
        const updated = await update_migration_task(editTask.id, updateData as MigrationTaskUpdate);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setToast('Task updated');
      } else {
        const created = await create_migration_task(taskForm);
        setTasks((prev) => [created, ...prev]);
        setToast('Task created');
      }
      setTaskModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!component) return null;

  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '0.75rem' }}>← Back</button>
          <h1 className="detail-title">{component.name}</h1>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className={`badge ${typeColors[component.component_type]}`}>{component.component_type}</span>
            <span className={`pill ${statusColors[component.migration_status]}`}>{component.migration_status.replace('_', ' ')}</span>
            <span className={`pill ${priorityColors[component.priority]}`}>{component.priority}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEditComponent}>Edit</button>
          <button className="btn btn-danger" onClick={handleDeleteComponent}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Paths</div>
          <div className="detail-row"><span className="detail-label">Angular Path</span><span className="detail-value" style={{ wordBreak: 'break-all' }}>{component.angular_path}</span></div>
          <div className="detail-row"><span className="detail-label">React Path</span><span className="detail-value" style={{ wordBreak: 'break-all' }}>{component.react_path || '—'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Details</div>
          <div className="detail-row"><span className="detail-label">Complexity</span><span className="detail-value"><div className="progress-bar"><div className="progress-fill" style={{ width: `${component.complexity_score * 10}%` }} /></div> {component.complexity_score}/10</span></div>
          <div className="detail-row"><span className="detail-label">Has RxJS</span><span className="detail-value">{component.has_rxjs ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}</span></div>
          <div className="detail-row"><span className="detail-label">Has NgRx</span><span className="detail-value">{component.has_ngrx ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Timestamps</div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(component.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(component.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      {component.description && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">Description</div>
          <div className="card-body">{component.description}</div>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Related Tasks ({tasks.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={openCreateTask}>+ Add Task</button>
      </div>
      {tasks.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <div className="empty-title">No tasks yet</div>
            <div className="empty-text">Create your first task for this component.</div>
            <button className="btn btn-primary" onClick={openCreateTask}>+ Add Task</button>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Est. Hours</th>
                <th>Actual Hours</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td><strong>{task.title}</strong></td>
                  <td><span className={`badge ${taskTypeColors[task.task_type]}`}>{task.task_type}</span></td>
                  <td><span className={`pill ${taskStatusColors[task.status]}`}>{task.status.replace('_', ' ')}</span></td>
                  <td>{task.assignee || '—'}</td>
                  <td>{task.estimated_hours ?? '—'}</td>
                  <td>{task.actual_hours ?? '—'}</td>
                  <td>
                    <div className="actions-cell">
                      <button className="icon-btn" title="Edit" onClick={() => openEditTask(task)}>✏️</button>
                      <button className="icon-btn danger" title="Delete" onClick={() => handleDeleteTask(task.id)}>🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdateComponent}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={compForm.name ?? ''} onChange={(e) => setCompForm({ ...compForm, name: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={compForm.component_type ?? ''} onChange={(e) => setCompForm({ ...compForm, component_type: e.target.value as ComponentUpdate['component_type'] })}>
                      {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={compForm.priority ?? ''} onChange={(e) => setCompForm({ ...compForm, priority: e.target.value as ComponentUpdate['priority'] })}>
                      {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input className="form-input" value={compForm.angular_path ?? ''} onChange={(e) => setCompForm({ ...compForm, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={compForm.react_path ?? ''} onChange={(e) => setCompForm({ ...compForm, react_path: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={compForm.description ?? ''} onChange={(e) => setCompForm({ ...compForm, description: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={compForm.migration_status ?? ''} onChange={(e) => setCompForm({ ...compForm, migration_status: e.target.value as ComponentUpdate['migration_status'] })}>
                      {MIGRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Complexity (1-10)</label>
                    <input className="form-input" type="number" min={1} max={10} value={compForm.complexity_score ?? 5} onChange={(e) => setCompForm({ ...compForm, complexity_score: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={compForm.has_rxjs ?? false} onChange={(e) => setCompForm({ ...compForm, has_rxjs: e.target.checked })} /> Has RxJS</label></div>
                  <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={compForm.has_ngrx ?? false} onChange={(e) => setCompForm({ ...compForm, has_ngrx: e.target.checked })} /> Has NgRx</label></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {taskModal && (
        <div className="modal-overlay" onClick={() => setTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editTask ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setTaskModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleTaskSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input className="form-input" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type <span className="required">*</span></label>
                    <select className="form-select" required value={taskForm.task_type} onChange={(e) => setTaskForm({ ...taskForm, task_type: e.target.value as MigrationTaskCreate['task_type'] })}>
                      {TASK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as MigrationTaskCreate['status'] })}>
                      {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={taskForm.description ?? ''} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input className="form-input" type="number" step="0.5" min={0.5} value={taskForm.estimated_hours ?? ''} onChange={(e) => setTaskForm({ ...taskForm, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input className="form-input" type="number" step="0.5" min={0} value={taskForm.actual_hours ?? ''} onChange={(e) => setTaskForm({ ...taskForm, actual_hours: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={taskForm.assignee ?? ''} onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={taskForm.notes ?? ''} onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editTask ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}