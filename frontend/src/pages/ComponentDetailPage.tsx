import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_tasks, create_task, update_task, delete_task, list_metrics, create_metric, delete_metric } from '../api-client';
import type { ComponentResponse, ComponentUpdate, TaskResponse, TaskCreate, TaskUpdate, MetricResponse, MetricCreate, TaskStatus, TaskType, MetricType, ComponentStatus } from '../types';
import { COMPONENT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_TYPE_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [compForm, setCompForm] = useState<ComponentUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ component_id: '', title: '', task_type: 'development' });
  const [metricForm, setMetricForm] = useState<MetricCreate>({ component_id: '', metric_type: 'lcp', value: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [comp, tasksData, metricsData] = await Promise.all([
          get_component(id),
          list_tasks({ component_id: id, page_size: 100 }),
          list_metrics({ component_id: id, page_size: 100 })
        ]);
        setComponent(comp);
        setTasks(tasksData.items);
        setMetrics(metricsData.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'pending': case 'todo': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'testing': case 'review': return 'pill pill-yellow';
      case 'completed': case 'done': return 'pill pill-green';
      default: return 'pill pill-gray';
    }
  };
  const getTypePillClass = (type: string) => {
    switch (type) {
      case 'development': return 'pill pill-purple';
      case 'testing': return 'pill pill-cyan';
      case 'review': return 'pill pill-orange';
      case 'documentation': return 'pill pill-teal';
      case 'deployment': return 'pill pill-indigo';
      default: return 'pill pill-gray';
    }
  };
  const openEditComponentModal = () => {
    if (!component) return;
    setCompForm({
      name: component.name,
      description: component.description,
      angular_path: component.angular_path,
      react_path: component.react_path,
      priority: component.priority,
      status: component.status,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      target_week: component.target_week
    });
    setShowEditModal(true);
  };
  const handleUpdateComponent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, compForm);
      setComponent(updated);
      setShowEditModal(false);
      showToast('Component updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openCreateTaskModal = () => {
    setEditingTask(null);
    setTaskForm({ component_id: id!, title: '', task_type: 'development', status: 'todo' });
    setShowTaskModal(true);
  };
  const openEditTaskModal = (task: TaskResponse) => {
    setEditingTask(task);
    setTaskForm({
      component_id: task.component_id,
      title: task.title,
      description: task.description,
      task_type: task.task_type,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee,
      due_date: task.due_date
    });
    setShowTaskModal(true);
  };
  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, taskForm as TaskUpdate);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        showToast('Task updated', 'success');
      } else {
        const created = await create_task(taskForm);
        setTasks(prev => [created, ...prev]);
        showToast('Task created', 'success');
      }
      setShowTaskModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openMetricModal = () => {
    setMetricForm({ component_id: id!, metric_type: 'lcp', value: 0 });
    setShowMetricModal(true);
  };
  const handleMetricSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_metric(metricForm);
      setMetrics(prev => [created, ...prev]);
      setShowMetricModal(false);
      showToast('Metric recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteMetric = async (metricId: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(metricId);
      setMetrics(prev => prev.filter(m => m.id !== metricId));
      showToast('Metric deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'task_type', header: 'Type', render: (v) => <span className={getTypePillClass(v as string)}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as string)}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => v ? <span className={`priority-badge priority-${v}`}>{String(v)}</span> : '-' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due', render: (v, row) => v ? <span className={row.is_overdue ? 'text-danger' : ''}>{String(v)}</span> : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEditTaskModal(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDeleteTask(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  const metricColumns: Column<MetricResponse>[] = [
    { key: 'metric_type', header: 'Type', render: (v) => String(v).toUpperCase() },
    { key: 'value', header: 'Value' },
    { key: 'target_value', header: 'Target', render: (v) => v || '-' },
    { key: 'unit', header: 'Unit', render: (v) => v || '-' },
    { key: 'meets_target', header: 'On Target', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn danger" onClick={() => handleDeleteMetric(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (!component) return <div className="empty-state"><p>Component not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{component.name}</h1>
          <span className={getStatusPillClass(component.status)}>{component.status.replace('_', ' ')}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditComponentModal}>Edit Component</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          {component.description && <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>{component.description}</p>}
          <div className="detail-meta">
            <div className="meta-item"><div className="meta-label">Priority</div><div className="meta-value"><span className={`priority-badge priority-${component.priority}`}>{component.priority}</span></div></div>
            <div className="meta-item"><div className="meta-label">Target Week</div><div className="meta-value">{component.target_week ? `Week ${component.target_week}` : '-'}</div></div>
            <div className="meta-item"><div className="meta-label">Estimated Hours</div><div className="meta-value">{component.estimated_hours ? `${component.estimated_hours}h` : '-'}</div></div>
            <div className="meta-item"><div className="meta-label">Actual Hours</div><div className="meta-value">{component.actual_hours ? `${component.actual_hours}h` : '-'}</div></div>
            <div className="meta-item"><div className="meta-label">Angular Path</div><div className="meta-value" style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{component.angular_path}</div></div>
            <div className="meta-item"><div className="meta-label">React Path</div><div className="meta-value" style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{component.react_path || '-'}</div></div>
          </div>
        </div>
      </div>
      <div className="section-header">
        <h2 className="section-title">Tasks ({tasks.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={openCreateTaskModal}>+ Add Task</button>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={taskColumns} emptyMessage="No tasks yet" rowClassName={(row) => row.is_overdue ? 'overdue' : ''} />
      </div>
      <div className="section-header">
        <h2 className="section-title">Metrics ({metrics.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={openMetricModal}>+ Record Metric</button>
      </div>
      <div className="card">
        <DataTable data={metrics} columns={metricColumns} emptyMessage="No metrics recorded" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdateComponent}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={compForm.name || ''} onChange={e => setCompForm({ ...compForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={3} value={compForm.description || ''} onChange={e => setCompForm({ ...compForm, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={compForm.status || ''} onChange={e => setCompForm({ ...compForm, status: e.target.value as ComponentStatus })}>
                      {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-input" value={compForm.priority || ''} onChange={e => setCompForm({ ...compForm, priority: Number(e.target.value) })}>
                      {[1, 2, 3, 4, 5].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input type="number" min="0" step="0.5" className="form-input" value={compForm.estimated_hours || ''} onChange={e => setCompForm({ ...compForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input type="number" min="0" step="0.5" className="form-input" value={compForm.actual_hours || ''} onChange={e => setCompForm({ ...compForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Week</label>
                  <input type="number" min="1" max="8" className="form-input" value={compForm.target_week || ''} onChange={e => setCompForm({ ...compForm, target_week: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleTaskSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={3} value={taskForm.description || ''} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type <span className="required">*</span></label>
                    <select className="form-input" value={taskForm.task_type} onChange={e => setTaskForm({ ...taskForm, task_type: e.target.value as TaskType })}>
                      {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={taskForm.status || 'todo'} onChange={e => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}>
                      {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-input" value={taskForm.priority || ''} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value ? Number(e.target.value) : undefined })}>
                      <option value="">None</option>
                      {[1, 2, 3, 4, 5].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input type="text" className="form-input" value={taskForm.assignee || ''} onChange={e => setTaskForm({ ...taskForm, assignee: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={taskForm.due_date || ''} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showMetricModal && (
        <div className="modal-overlay" onClick={() => setShowMetricModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Metric</h2>
              <button className="modal-close" onClick={() => setShowMetricModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleMetricSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Metric Type <span className="required">*</span></label>
                  <select className="form-input" value={metricForm.metric_type} onChange={e => setMetricForm({ ...metricForm, metric_type: e.target.value as MetricType })}>
                    {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Value <span className="required">*</span></label>
                    <input type="number" step="0.01" className="form-input" value={metricForm.value} onChange={e => setMetricForm({ ...metricForm, value: Number(e.target.value) })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Value</label>
                    <input type="number" step="0.01" className="form-input" value={metricForm.target_value || ''} onChange={e => setMetricForm({ ...metricForm, target_value: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input type="text" className="form-input" placeholder="e.g., ms, KB, %" value={metricForm.unit || ''} onChange={e => setMetricForm({ ...metricForm, unit: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-input" rows={2} value={metricForm.notes || ''} onChange={e => setMetricForm({ ...metricForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMetricModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}