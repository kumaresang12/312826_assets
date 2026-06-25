import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_tasks, create_task, update_task, delete_task } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TaskResponse, TaskCreate, TaskUpdate, ModuleStatus, ModulePhase, Priority, TaskStatus } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS, PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const phaseLabels: Record<ModulePhase, string> = { foundation: 'Phase 1', core_features: 'Phase 2', advanced_features: 'Phase 3', optimization: 'Phase 4' };
const statusColors: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const taskStatusColors: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', in_review: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<Priority, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [createTaskForm, setCreateTaskForm] = useState<TaskCreate>({ title: '', module_id: id || '' });
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [editTaskForm, setEditTaskForm] = useState<TaskUpdate>({});
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [mod, taskRes] = await Promise.all([get_module(id), list_tasks({ module_id: id })]);
      setModule(mod);
      setTasks(taskRes.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const openEdit = () => {
    if (!module) return;
    setEditForm({ name: module.name, description: module.description || '', phase: module.phase, status: module.status, priority: module.priority, progress: module.progress, estimated_hours: module.estimated_hours || undefined, actual_hours: module.actual_hours, target_start_date: module.target_start_date || '', target_end_date: module.target_end_date || '', notes: module.notes || '' });
    setShowEdit(true);
  };
  const handleEditSave = async () => {
    if (!id) return;
    try {
      await update_module(id, editForm);
      showToast('Module updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleCreateTask = async () => {
    try {
      await create_task({ ...createTaskForm, module_id: id || '' });
      showToast('Task created');
      setShowCreateTask(false);
      setCreateTaskForm({ title: '', module_id: id || '' });
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openTaskEdit = (t: TaskResponse) => {
    setEditTask(t);
    setEditTaskForm({ title: t.title, description: t.description || '', module_id: t.module_id, assignee_id: t.assignee_id, status: t.status, priority: t.priority, estimated_hours: t.estimated_hours || undefined, actual_hours: t.actual_hours, due_date: t.due_date || '' });
  };
  const handleTaskEdit = async () => {
    if (!editTask) return;
    try {
      await update_task(editTask.id, editTaskForm);
      showToast('Task updated');
      setEditTask(null);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleTaskDelete = async (taskId: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(taskId);
      showToast('Task deleted');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!module) return <div className="empty-state">Module not found</div>;
  const progressClass = module.progress < 25 ? 'low' : module.progress < 75 ? 'mid' : 'high';
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'assignee_name', header: 'Assignee', render: (_, r) => r.assignee_name || '-' },
    { key: 'status', header: 'Status', render: (_, r) => <span className={`pill ${taskStatusColors[r.status]}`}>{r.status.replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (_, r) => <span className={`pill ${priorityColors[r.priority]}`}>{r.priority}</span> },
    { key: 'due_date', header: 'Due Date', render: (_, r) => <span>{r.due_date || '-'}{r.is_overdue && <span className="pill pill-red" style={{ marginLeft: '0.5rem' }}>Overdue</span>}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{module.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Module</button>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value">{phaseLabels[module.phase]}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusColors[module.status]}`}>{module.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${priorityColors[module.priority]}`}>{module.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: '100px' }}><div className={`progress-fill ${progressClass}`} style={{ width: `${module.progress}%` }} /></div>{module.progress}%</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{module.estimated_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{module.actual_hours}</div></div>
          <div className="detail-item"><div className="detail-label">Target Start</div><div className="detail-value">{module.target_start_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Target End</div><div className="detail-value">{module.target_end_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Tasks</div><div className="detail-value">{module.task_count}</div></div>
        </div>
        {module.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><p>{module.description}</p></div>}
        {module.notes && <div style={{ marginTop: '1rem' }}><div className="detail-label">Notes</div><p>{module.notes}</p></div>}
      </div>
      <div className="page-header">
        <h2 className="section-title">Tasks</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateTask(true)}>+ Add Task</button>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={taskColumns} actions={t => (
          <div className="actions">
            <button className="btn-icon" onClick={() => openTaskEdit(t)}>✏️</button>
            <button className="btn-icon danger" onClick={() => handleTaskDelete(t.id)}>🗑️</button>
          </div>
        )} />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Module</span><button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Phase</label><select className="form-select" value={editForm.phase || ''} onChange={e => setEditForm({ ...editForm, phase: e.target.value as ModulePhase })}>{MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{phaseLabels[p]}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Progress (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.progress ?? ''} onChange={e => setEditForm({ ...editForm, progress: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" value={editForm.actual_hours || ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Target Start</label><input type="date" className="form-input" value={editForm.target_start_date || ''} onChange={e => setEditForm({ ...editForm, target_start_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Target End</label><input type="date" className="form-input" value={editForm.target_end_date || ''} onChange={e => setEditForm({ ...editForm, target_end_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditSave}>Save</button></div>
          </div>
        </div>
      )}
      {showCreateTask && (
        <div className="modal-overlay" onClick={() => setShowCreateTask(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Create Task</span><button className="btn-icon" onClick={() => setShowCreateTask(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={createTaskForm.title} onChange={e => setCreateTaskForm({ ...createTaskForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createTaskForm.description || ''} onChange={e => setCreateTaskForm({ ...createTaskForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={createTaskForm.priority || 'medium'} onChange={e => setCreateTaskForm({ ...createTaskForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" value={createTaskForm.estimated_hours || ''} onChange={e => setCreateTaskForm({ ...createTaskForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={createTaskForm.due_date || ''} onChange={e => setCreateTaskForm({ ...createTaskForm, due_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateTask(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateTask}>Create</button></div>
          </div>
        </div>
      )}
      {editTask && (
        <div className="modal-overlay" onClick={() => setEditTask(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Task</span><button className="btn-icon" onClick={() => setEditTask(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={editTaskForm.title || ''} onChange={e => setEditTaskForm({ ...editTaskForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editTaskForm.description || ''} onChange={e => setEditTaskForm({ ...editTaskForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editTaskForm.status || ''} onChange={e => setEditTaskForm({ ...editTaskForm, status: e.target.value as TaskStatus })}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={editTaskForm.priority || ''} onChange={e => setEditTaskForm({ ...editTaskForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" value={editTaskForm.estimated_hours || ''} onChange={e => setEditTaskForm({ ...editTaskForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" value={editTaskForm.actual_hours || ''} onChange={e => setEditTaskForm({ ...editTaskForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={editTaskForm.due_date || ''} onChange={e => setEditTaskForm({ ...editTaskForm, due_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditTask(null)}>Cancel</button><button className="btn btn-primary" onClick={handleTaskEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}