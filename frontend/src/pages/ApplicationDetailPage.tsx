import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, delete_application, list_tasks, create_task, update_task, delete_task } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, TaskResponse, TaskCreate, TaskUpdate, TaskStatus, Priority, Wave, ApplicationStatus } from '../types';
import { WAVE_OPTIONS, APPLICATION_STATUS_OPTIONS, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS, WAVE_LABELS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAppModal, setShowAppModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [appForm, setAppForm] = useState<ApplicationUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', application_id: id || '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadApp = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_application(id);
      setApp(data);
      setAppForm({
        name: data.name,
        description: data.description || '',
        wave: data.wave,
        status: data.status,
        source_environment: data.source_environment,
        target_aws_services: data.target_aws_services,
        target_completion_date: data.target_completion_date || '',
        owner: data.owner || '',
        estimated_downtime_hours: data.estimated_downtime_hours || undefined,
        notes: data.notes || ''
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTasks = async () => {
    if (!id) return;
    setTasksLoading(true);
    try {
      const res = await list_tasks({ application_id: id, page_size: 100 });
      setTasks(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setTasksLoading(false);
    }
  };
  useEffect(() => { loadApp(); loadTasks(); }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleUpdateApp = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, appForm);
      setApp(updated);
      setShowAppModal(false);
      showToast('Application updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteApp = async () => {
    if (!id || !window.confirm('Delete this application and all its tasks?')) return;
    try {
      await delete_application(id);
      navigate('/applications');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openCreateTask = () => {
    setEditTask(null);
    setTaskForm({ title: '', application_id: id || '', priority: 'medium' });
    setShowTaskModal(true);
  };
  const openEditTask = (task: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      application_id: task.application_id,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee || '',
      due_date: task.due_date || '',
      estimated_hours: task.estimated_hours || undefined,
      actual_hours: task.actual_hours || undefined
    });
    setShowTaskModal(true);
  };
  const handleSubmitTask = async () => {
    setSaving(true);
    try {
      if (editTask) {
        const updated = await update_task(editTask.id, taskForm as TaskUpdate);
        setTasks(t => t.map(x => x.id === updated.id ? updated : x));
        showToast('Task updated', 'success');
      } else {
        await create_task(taskForm);
        loadTasks();
        loadApp();
        showToast('Task created', 'success');
      }
      setShowTaskModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteTask = async (task: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(task.id);
      setTasks(t => t.filter(x => x.id !== task.id));
      loadApp();
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleTaskStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
      loadApp();
      setStatusDropdown(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'completed': return 'pill-green';
      case 'in_progress': return 'pill-blue';
      case 'blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  const getPriorityClass = (priority: Priority) => {
    switch (priority) {
      case 'critical': return 'pill-red';
      case 'high': return 'pill-orange';
      case 'medium': return 'pill-yellow';
      default: return 'pill-gray';
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error || !app) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error || 'Application not found'}</div>;
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityClass(v as Priority)}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="pill-wrapper">
        <span className={`pill ${getStatusClass(v as string)}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
          {(v as string).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="inline-dropdown">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="inline-dropdown-item" onClick={(e) => { e.stopPropagation(); handleTaskStatusChange(row, s); }}>
                {s.replace('_', ' ')}
              </div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span>
        {v ? new Date(v as string).toLocaleDateString() : '-'}
        {row.is_overdue && <span className="badge badge-overdue" style={{ marginLeft: '8px' }}>Overdue</span>}
      </span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={(e) => openEditTask(row, e)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button className="action-btn danger" onClick={(e) => handleDeleteTask(row, e)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
          </svg>
        </button>
      </div>
    )}
  ];
  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '12px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
            </svg>
            Back
          </button>
          <h1 className="detail-title">{app.name}</h1>
          <span className={`pill ${getStatusClass(app.status)}`} style={{ marginTop: '8px', display: 'inline-block' }}>
            {app.status.replace('_', ' ')}
          </span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => setShowAppModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDeleteApp}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
            Delete
          </button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Wave</div>
          <div className="detail-value">{WAVE_LABELS[app.wave]}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Owner</div>
          <div className="detail-value">{app.owner || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Source Environment</div>
          <div className="detail-value">{app.source_environment}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Target AWS Services</div>
          <div className="detail-value">{app.target_aws_services}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Target Completion Date</div>
          <div className="detail-value">{app.target_completion_date ? new Date(app.target_completion_date).toLocaleDateString() : '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Estimated Downtime</div>
          <div className="detail-value">{app.estimated_downtime_hours ? `${app.estimated_downtime_hours} hours` : '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Task Progress</div>
          <div className="detail-value">{app.completed_task_count} / {app.task_count} tasks completed</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(app.created_at).toLocaleDateString()}</div>
        </div>
      </div>
      {app.description && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="detail-label">Description</div>
          <p style={{ marginTop: '8px' }}>{app.description}</p>
        </div>
      )}
      {app.notes && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="detail-label">Notes</div>
          <p style={{ marginTop: '8px' }}>{app.notes}</p>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '600' }}>Tasks ({tasks.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={openCreateTask}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Task
        </button>
      </div>
      <DataTable
        data={tasks}
        columns={taskColumns}
        loading={tasksLoading}
        emptyMessage="No tasks for this application. Click +Add Task to create one."
      />
      {showAppModal && (
        <div className="modal-overlay" onClick={() => setShowAppModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowAppModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={appForm.name || ''} onChange={e => setAppForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={appForm.description || ''} onChange={e => setAppForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-input" value={appForm.wave || ''} onChange={e => setAppForm(f => ({ ...f, wave: e.target.value as Wave }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{WAVE_LABELS[w]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={appForm.status || ''} onChange={e => setAppForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Source Environment</label>
                <input className="form-input" value={appForm.source_environment || ''} onChange={e => setAppForm(f => ({ ...f, source_environment: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target AWS Services</label>
                <input className="form-input" value={appForm.target_aws_services || ''} onChange={e => setAppForm(f => ({ ...f, target_aws_services: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input type="date" className="form-input" value={appForm.target_completion_date || ''} onChange={e => setAppForm(f => ({ ...f, target_completion_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={appForm.owner || ''} onChange={e => setAppForm(f => ({ ...f, owner: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Downtime (hours)</label>
                <input type="number" min="0" step="0.5" className="form-input" value={appForm.estimated_downtime_hours || ''} onChange={e => setAppForm(f => ({ ...f, estimated_downtime_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={appForm.notes || ''} onChange={e => setAppForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAppModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateApp} disabled={saving}>
                {saving ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editTask ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              {editTask && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={taskForm.status || 'pending'} onChange={e => setTaskForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input" value={taskForm.priority || 'medium'} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={taskForm.assignee || ''} onChange={e => setTaskForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={taskForm.due_date || ''} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" min="0" step="0.5" className="form-input" value={taskForm.estimated_hours || ''} onChange={e => setTaskForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              {editTask && (
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" min="0" step="0.5" className="form-input" value={taskForm.actual_hours || ''} onChange={e => setTaskForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmitTask} disabled={saving || !taskForm.title}>
                {saving ? 'Saving...' : editTask ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}