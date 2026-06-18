import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_tasks, create_task, update_task, delete_task } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, TaskResponse, TaskCreate, TaskUpdate, TaskStatus, TaskPriority, ApplicationStatus, Tier, MigrationStrategy } from '../types';
import { APPLICATION_STATUS_OPTIONS, TIER_OPTIONS, MIGRATION_STRATEGY_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [appForm, setAppForm] = useState<ApplicationUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', application_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appRes, taskRes] = await Promise.all([get_application(id), list_tasks({ application_id: id, page_size: 100 })]);
      setApp(appRes);
      setTasks(taskRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditApp = () => {
    if (!app) return;
    setAppForm({ name: app.name, description: app.description || '', wave_id: app.wave_id, tier: app.tier, migration_strategy: app.migration_strategy, owner: app.owner || '', tech_stack: app.tech_stack || '', dependencies: app.dependencies || '', status: app.status });
    setEditModalOpen(true);
  };
  const handleAppSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_application(id, appForm);
      showToast('Application updated', 'success');
      setEditModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openCreateTask = () => {
    setEditingTask(null);
    setTaskForm({ title: '', application_id: id || '', priority: 'medium', status: 'pending' });
    setTaskModalOpen(true);
  };
  const openEditTask = (task: TaskResponse) => {
    setEditingTask(task);
    setTaskForm({ title: task.title, application_id: task.application_id, priority: task.priority, status: task.status, assignee: task.assignee || '', due_date: task.due_date || '', description: task.description || '', notes: task.notes || '' });
    setTaskModalOpen(true);
  };
  const handleTaskSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingTask) {
        const updateData: TaskUpdate = { ...taskForm };
        await update_task(editingTask.id, updateData);
        showToast('Task updated', 'success');
      } else {
        await create_task(taskForm);
        showToast('Task created', 'success');
      }
      setTaskModalOpen(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(taskId);
      showToast('Task deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', validated: 'pill-purple', retired: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getTierPill = (tier: Tier) => {
    const colors: Record<Tier, string> = { tier_1: 'pill-red', tier_2: 'pill-orange', tier_3: 'pill-gray' };
    return <span className={`pill ${colors[tier]}`}>{tier.replace('_', ' ')}</span>;
  };
  const getTaskStatusPill = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-orange', failed: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getTaskPriorityPill = (priority: TaskPriority) => {
    const colors: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (v) => getTaskPriorityPill(v as TaskPriority) },
    { key: 'status', header: 'Status', render: (v) => getTaskStatusPill(v as TaskStatus) },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (<>{v || '-'}{row.is_overdue && <span className="overdue-icon">⚠️</span>}</>) },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!app) return <div className="card"><p>Application not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{app.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditApp}>Edit Application</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{app.wave_name}</div></div>
          <div className="detail-item"><div className="detail-label">Tier</div><div className="detail-value">{getTierPill(app.tier)}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(app.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Migration Strategy</div><div className="detail-value"><span className="pill pill-gray">{app.migration_strategy}</span></div></div>
          <div className="detail-item"><div className="detail-label">Owner</div><div className="detail-value">{app.owner || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Tech Stack</div><div className="detail-value">{app.tech_stack || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Dependencies</div><div className="detail-value">{app.dependencies || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Tasks</div><div className="detail-value">{app.task_count}</div></div>
        </div>
        {app.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><p>{app.description}</p></div>}
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Tasks ({tasks.length})</h2>
          <button className="btn btn-primary" onClick={openCreateTask}>+ Add Task</button>
        </div>
        {tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No tasks yet</div>
            <p>Add tasks to track migration progress.</p>
          </div>
        ) : (
          <DataTable data={tasks} columns={taskColumns} actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => openEditTask(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDeleteTask(row.id)} title="Delete">🗑️</button>
            </>
          )} />
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={appForm.name || ''} onChange={(e) => setAppForm({ ...appForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tier</label>
                <select className="form-select" value={appForm.tier || app.tier} onChange={(e) => setAppForm({ ...appForm, tier: e.target.value as Tier })}>
                  {TIER_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Strategy</label>
                <select className="form-select" value={appForm.migration_strategy || app.migration_strategy} onChange={(e) => setAppForm({ ...appForm, migration_strategy: e.target.value as MigrationStrategy })}>
                  {MIGRATION_STRATEGY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={appForm.status || app.status} onChange={(e) => setAppForm({ ...appForm, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={appForm.owner || ''} onChange={(e) => setAppForm({ ...appForm, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Stack</label>
                <input className="form-input" value={appForm.tech_stack || ''} onChange={(e) => setAppForm({ ...appForm, tech_stack: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={appForm.dependencies || ''} onChange={(e) => setAppForm({ ...appForm, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={appForm.description || ''} onChange={(e) => setAppForm({ ...appForm, description: e.target.value })}></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAppSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {taskModalOpen && (
        <div className="modal-overlay" onClick={() => setTaskModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="modal-close" onClick={() => setTaskModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={taskForm.priority || 'medium'} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={taskForm.status || 'pending'} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={taskForm.assignee || ''} onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={taskForm.due_date || ''} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={taskForm.description || ''} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={taskForm.notes || ''} onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setTaskModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTaskSubmit} disabled={submitting || !taskForm.title}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}