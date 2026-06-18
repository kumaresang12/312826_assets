import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_tasks, create_task } from '../api-client';
import type { ComponentResponse, ComponentUpdateRequest, TaskResponse, TaskCreateRequest, MigrationStatus, Priority, TaskListParams } from '../types';
import { MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdateRequest>({});
  const [taskForm, setTaskForm] = useState<TaskCreateRequest>({ title: '', component_id: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [comp, taskRes] = await Promise.all([get_component(id), list_tasks({ component_id: id } as TaskListParams)]);
      setComponent(comp);
      setTasks(taskRes.items);
      setTaskForm(prev => ({ ...prev, component_id: id }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEdit = () => {
    if (!component) return;
    setEditForm({ name: component.name, description: component.description || '', angular_path: component.angular_path || '', migration_status: component.migration_status, priority: component.priority, typescript_coverage: component.typescript_coverage, notes: component.notes || '' });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setShowEdit(false);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateTask = async () => {
    setSaving(true);
    try {
      await create_task(taskForm);
      setShowAddTask(false);
      setTaskForm({ title: '', component_id: id || '' });
      setToast('Task created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: MigrationStatus) => {
    const colors: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: Priority) => {
    const colors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const getCoverageColor = (coverage: number) => coverage >= 80 ? 'green' : coverage >= 50 ? 'yellow' : 'red';
  if (loading) return <div className="card">Loading component details...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!component) return <div className="card">Component not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{component.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Component</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Basic Info</h3>
              <div className="detail-field"><div className="detail-label">Type</div><div className="detail-value">{component.component_type.replace('-', ' ')}</div></div>
              <div className="detail-field"><div className="detail-label">State Management</div><div className="detail-value">{component.state_management}</div></div>
              <div className="detail-field"><div className="detail-label">Migration Phase</div><div className="detail-value">Phase {component.migration_phase}</div></div>
              <div className="detail-field"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(component.migration_status)}</div></div>
              <div className="detail-field"><div className="detail-label">Priority</div><div className="detail-value">{getPriorityPill(component.priority)}</div></div>
            </div>
          </div>
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Paths & Coverage</h3>
              <div className="detail-field"><div className="detail-label">React Path</div><div className="detail-value">{component.react_path || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Angular Path</div><div className="detail-value">{component.angular_path || '-'}</div></div>
              <div className="detail-field">
                <div className="detail-label">TypeScript Coverage</div>
                <div className="detail-value">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div className="progress-bar" style={{ width: '100px' }}><div className={`progress-fill ${getCoverageColor(component.typescript_coverage)}`} style={{ width: `${component.typescript_coverage}%` }} /></div>
                    <span>{component.typescript_coverage.toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {component.description && (
          <div className="detail-section">
            <h3 className="detail-section-title">Description</h3>
            <p>{component.description}</p>
          </div>
        )}
        {component.notes && (
          <div className="detail-section">
            <h3 className="detail-section-title">Notes</h3>
            <p>{component.notes}</p>
          </div>
        )}
        <div className="detail-section">
          <div className="detail-field"><div className="detail-label">Created</div><div className="detail-value">{new Date(component.created_at).toLocaleString()}</div></div>
          <div className="detail-field"><div className="detail-label">Updated</div><div className="detail-value">{new Date(component.updated_at).toLocaleString()}</div></div>
        </div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="detail-section-title" style={{ marginBottom: 0 }}>Related Tasks ({tasks.length})</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setShowAddTask(true)}>+ Add Task</button>
        </div>
        {tasks.length === 0 ? (
          <p style={{ color: 'var(--gray-500)', textAlign: 'center', padding: '1rem' }}>No tasks found for this component.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Task #</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td>{task.task_number}</td>
                  <td>{task.title}</td>
                  <td><span className={`pill ${task.status === 'completed' ? 'pill-green' : task.status === 'in_progress' ? 'pill-blue' : task.status === 'review' ? 'pill-yellow' : 'pill-gray'}`}>{task.status.replace('_', ' ')}</span></td>
                  <td>{getPriorityPill(task.priority)}</td>
                  <td>{task.assignee || '-'}</td>
                  <td>{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'} {task.is_overdue && <span className="overdue-badge">Overdue</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={editForm.angular_path || ''} onChange={e => setEditForm({ ...editForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Migration Status</label>
                <select className="form-select" value={editForm.migration_status || ''} onChange={e => setEditForm({ ...editForm, migration_status: e.target.value as MigrationStatus })}>
                  {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">TypeScript Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.typescript_coverage ?? ''} onChange={e => setEditForm({ ...editForm, typescript_coverage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAddTask && (
        <div className="modal-overlay" onClick={() => setShowAddTask(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Task for {component.name}</h3>
              <button className="modal-close" onClick={() => setShowAddTask(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={taskForm.priority || 'medium'} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={taskForm.assignee || ''} onChange={e => setTaskForm({ ...taskForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={taskForm.due_date || ''} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" value={taskForm.estimated_hours || ''} onChange={e => setTaskForm({ ...taskForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddTask(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTask} disabled={saving || !taskForm.title}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}