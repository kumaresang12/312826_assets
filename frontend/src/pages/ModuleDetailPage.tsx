import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_tasks, create_task, update_task, delete_task, list_quality_checks, create_quality_check, delete_quality_check } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MODULE_STATUS_OPTIONS, COMPLEXITY_OPTIONS, FRAMEWORK_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, CHECK_TYPE_OPTIONS } from '../types';
import type { ModuleResponse, ModuleUpdate, TaskResponse, TaskCreate, TaskUpdate, QualityCheckResponse, QualityCheckCreate, ModuleStatus, Complexity, Framework, TaskStatus, TaskPriority, CheckType } from '../types';

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [qualityChecks, setQualityChecks] = useState<QualityCheckResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [showQCModal, setShowQCModal] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', module_id: '', priority: 'medium' });
  const [editTaskForm, setEditTaskForm] = useState<TaskUpdate>({});
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [qcForm, setQcForm] = useState<QualityCheckCreate>({ module_id: '', check_type: 'unit_test', passed: true });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [mod, taskData, qcData] = await Promise.all([
        get_module(id),
        list_tasks({ module_id: id, page_size: 100 }),
        list_quality_checks({ module_id: id, page_size: 100 }),
      ]);
      setModule(mod);
      setTasks(taskData.items);
      setQualityChecks(qcData.items);
      setTaskForm((f) => ({ ...f, module_id: id }));
      setQcForm((f) => ({ ...f, module_id: id }));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const openEditModal = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      description: module.description || '',
      complexity: module.complexity,
      priority: module.priority,
      status: module.status,
      framework: module.framework,
      progress_percent: module.progress_percent,
      estimated_hours: module.estimated_hours || undefined,
      actual_hours: module.actual_hours || undefined,
      dependencies: module.dependencies,
    });
    setShowEditModal(true);
  };

  const handleUpdateModule = async () => {
    if (!id) return;
    try {
      await update_module(id, editForm);
      setShowEditModal(false);
      setToast('Module updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateTask = async () => {
    try {
      await create_task(taskForm);
      setShowTaskModal(false);
      setTaskForm({ title: '', module_id: id || '', priority: 'medium' });
      setToast('Task created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditTaskModal = (task: TaskResponse) => {
    setEditingTask(task);
    setEditTaskForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      assignee: task.assignee || '',
      due_date: task.due_date || '',
    });
    setShowEditTaskModal(true);
  };

  const handleUpdateTask = async () => {
    if (!editingTask) return;
    try {
      await update_task(editingTask.id, editTaskForm);
      setShowEditTaskModal(false);
      setEditingTask(null);
      setToast('Task updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(taskId);
      setToast('Task deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateQC = async () => {
    try {
      await create_quality_check(qcForm);
      setShowQCModal(false);
      setQcForm({ module_id: id || '', check_type: 'unit_test', passed: true });
      setToast('Quality check created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDeleteQC = async (checkId: string) => {
    if (!window.confirm('Are you sure you want to delete this quality check?')) return;
    try {
      await delete_quality_check(checkId);
      setToast('Quality check deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPillClass = (status: ModuleStatus) => {
    switch (status) {
      case 'pending': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'completed': return 'pill pill-green';
      case 'blocked': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  const getTaskStatusPillClass = (status: TaskStatus) => {
    switch (status) {
      case 'todo': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'review': return 'pill pill-yellow';
      case 'done': return 'pill pill-green';
      default: return 'pill pill-gray';
    }
  };

  const getPriorityPillClass = (priority: TaskPriority) => {
    switch (priority) {
      case 'low': return 'pill pill-gray';
      case 'medium': return 'pill pill-blue';
      case 'high': return 'pill pill-orange';
      case 'critical': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  const taskColumns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={getPriorityPillClass(v as TaskPriority)}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getTaskStatusPillClass(v as TaskStatus)}>{(v as string).replace('_', ' ')}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => (v ? String(v) : '-') },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (v, row) => (
        <span>
          {v ? String(v) : '-'}
          {row.is_overdue && <span className="overdue-badge">Overdue</span>}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => openEditTaskModal(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDeleteTask(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  const qcColumns: Column<QualityCheckResponse>[] = [
    { key: 'check_type', header: 'Type', render: (v) => (v as string).replace('_', ' ') },
    { key: 'passed', header: 'Status', render: (v) => <span className={v ? 'check-pass' : 'check-fail'}>{v ? '✓ Passed' : '✗ Failed'}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => (v !== null ? `${v}%` : '-') },
    { key: 'metric_value', header: 'Metric', render: (v, row) => (v !== null ? `${v} ${row.metric_unit || ''}` : '-') },
    { key: 'notes', header: 'Notes', render: (v) => (v ? String(v) : '-') },
    { key: 'created_at', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => handleDeleteQC(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!module) {
    return <div className="empty-state">Module not found</div>;
  }

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{module.name}</h1>
          <div className="detail-meta">
            <span className={getStatusPillClass(module.status)}>{module.status.replace('_', ' ')}</span>
            <span className="pill pill-gray">{module.framework}</span>
            <span className="pill pill-gray">{module.complexity} complexity</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate('/modules')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-item-label">Progress</div>
          <div className="detail-item-value">
            <div className="progress-bar" style={{ marginBottom: '0.25rem' }}>
              <div className="progress-fill" style={{ width: `${module.progress_percent}%` }}></div>
            </div>
            {module.progress_percent}%
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Priority</div>
          <div className="detail-item-value">{module.priority}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Estimated Hours</div>
          <div className="detail-item-value">{module.estimated_hours ?? '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Actual Hours</div>
          <div className="detail-item-value">{module.actual_hours ?? '-'}</div>
        </div>
      </div>
      {module.description && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-body">
            <strong>Description:</strong> {module.description}
          </div>
        </div>
      )}
      {module.dependencies.length > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-body">
            <strong>Dependencies:</strong> {module.dependencies.join(', ')}
          </div>
        </div>
      )}
      <div className="detail-section" style={{ marginTop: '2rem' }}>
        <div className="detail-section-title">
          Tasks ({tasks.length})
          <button className="btn btn-sm btn-primary" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
        </div>
        <DataTable data={tasks} columns={taskColumns} keyField="id" />
      </div>
      <div className="detail-section">
        <div className="detail-section-title">
          Quality Checks ({qualityChecks.length})
          <button className="btn btn-sm btn-primary" onClick={() => setShowQCModal(true)}>+ Add Quality Check</button>
        </div>
        <DataTable data={qualityChecks} columns={qcColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity} onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1-10)</label>
                <input type="number" className="form-input" min="1" max="10" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Framework</label>
                <select className="form-select" value={editForm.framework} onChange={(e) => setEditForm({ ...editForm, framework: e.target.value as Framework })}>
                  {FRAMEWORK_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.progress_percent ?? ''} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="1" value={editForm.estimated_hours || ''} onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" min="0" value={editForm.actual_hours || ''} onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateModule}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={taskForm.description || ''} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={taskForm.assignee || ''} onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={taskForm.due_date || ''} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTask} disabled={!taskForm.title}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditTaskModal && editingTask && (
        <div className="modal-overlay" onClick={() => setShowEditTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditTaskModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={editTaskForm.title || ''} onChange={(e) => setEditTaskForm({ ...editTaskForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editTaskForm.description || ''} onChange={(e) => setEditTaskForm({ ...editTaskForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editTaskForm.priority} onChange={(e) => setEditTaskForm({ ...editTaskForm, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editTaskForm.status} onChange={(e) => setEditTaskForm({ ...editTaskForm, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={editTaskForm.assignee || ''} onChange={(e) => setEditTaskForm({ ...editTaskForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editTaskForm.due_date || ''} onChange={(e) => setEditTaskForm({ ...editTaskForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateTask}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showQCModal && (
        <div className="modal-overlay" onClick={() => setShowQCModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Quality Check</h2>
              <button className="modal-close" onClick={() => setShowQCModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Check Type</label>
                <select className="form-select" value={qcForm.check_type} onChange={(e) => setQcForm({ ...qcForm, check_type: e.target.value as CheckType })}>
                  {CHECK_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <div className="form-checkbox-group">
                  <input type="checkbox" className="form-checkbox" checked={qcForm.passed} onChange={(e) => setQcForm({ ...qcForm, passed: e.target.checked })} />
                  <label className="form-label">Passed</label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={qcForm.coverage_percent || ''} onChange={(e) => setQcForm({ ...qcForm, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Metric Value</label>
                <input type="number" className="form-input" value={qcForm.metric_value || ''} onChange={(e) => setQcForm({ ...qcForm, metric_value: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Metric Unit</label>
                <input type="text" className="form-input" value={qcForm.metric_unit || ''} onChange={(e) => setQcForm({ ...qcForm, metric_unit: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={qcForm.notes || ''} onChange={(e) => setQcForm({ ...qcForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowQCModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateQC}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}