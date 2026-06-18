import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, get_tasks, get_users, update_project, create_task, update_task, delete_task } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import type { ProjectResponse, ProjectUpdate, TaskResponse, TaskCreate, TaskUpdate, UserResponse } from '../types';
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [projectForm, setProjectForm] = useState<ProjectUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', project_id: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [proj, taskRes, userRes] = await Promise.all([
          get_project(id),
          get_tasks({ project_id: id, page_size: 100 }),
          get_users({ page_size: 100 }),
        ]);
        setProject(proj);
        setTasks(taskRes.items);
        setUsers(userRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openEditProjectModal = () => {
    if (!project) return;
    setProjectForm({ name: project.name, description: project.description, owner_id: project.owner_id, status: project.status, start_date: project.start_date, end_date: project.end_date });
    setEditModalOpen(true);
  };
  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_project(id, projectForm);
      setProject(updated);
      setEditModalOpen(false);
      showToast('Project updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openCreateTaskModal = () => {
    setEditingTask(null);
    setTaskForm({ title: '', project_id: id || '', status: 'todo', priority: 'medium' });
    setTaskModalOpen(true);
  };
  const openEditTaskModal = (task: TaskResponse) => {
    setEditingTask(task);
    setTaskForm({ title: task.title, description: task.description, project_id: task.project_id, assignee_id: task.assignee_id, status: task.status, priority: task.priority, due_date: task.due_date });
    setTaskModalOpen(true);
  };
  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, taskForm as TaskUpdate);
        setTasks(tasks.map(t => t.id === updated.id ? updated : t));
        showToast('Task updated successfully');
      } else {
        const created = await create_task(taskForm);
        setTasks([created, ...tasks]);
        showToast('Task created successfully');
      }
      setTaskModalOpen(false);
      setEditingTask(null);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteTask = async (task: TaskResponse) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      setTasks(tasks.filter(t => t.id !== task.id));
      showToast('Task deleted successfully');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return 'blue';
      case 'active': return 'green';
      case 'on_hold': return 'yellow';
      case 'completed': return 'gray';
      case 'cancelled': return 'red';
      case 'todo': return 'gray';
      case 'in_progress': return 'blue';
      case 'review': return 'yellow';
      case 'done': return 'green';
      default: return 'gray';
    }
  };
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'gray';
      case 'medium': return 'blue';
      case 'high': return 'orange';
      case 'urgent': return 'red';
      default: return 'gray';
    }
  };
  if (loading) return <div className="loading">Loading project...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!project) return <div className="empty-state"><div className="empty-state-title">Project not found</div></div>;
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => String(v ?? 'Unassigned') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getStatusColor(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${getPriorityColor(String(v))}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'is_overdue', header: '', render: (v, row) => row.is_overdue ? <span className="overdue-badge">Overdue</span> : null },
  ];
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{project.name}</h1>
          <span className={`pill pill-${getStatusColor(project.status)}`}>{project.status.replace('_', ' ')}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditProjectModal}>Edit Project</button>
        </div>
      </div>
      <div className="detail-card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Owner</div><div className="detail-value">{project.owner_name}</div></div>
          <div className="detail-item"><div className="detail-label">Tasks</div><div className="detail-value">{project.task_count}</div></div>
          <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{project.start_date ? new Date(project.start_date).toLocaleDateString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">End Date</div><div className="detail-value">{project.end_date ? new Date(project.end_date).toLocaleDateString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(project.created_at).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(project.updated_at).toLocaleDateString()}</div></div>
        </div>
        {project.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{project.description}</div></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="section-title">Tasks</h2>
        <button className="btn btn-primary" onClick={openCreateTaskModal}>+ Add Task</button>
      </div>
      <div className="table-container">
        <DataTable data={tasks} columns={taskColumns} keyField="id" actions={(task) => (
          <>
            <button className="icon-btn edit" onClick={() => openEditTaskModal(task)} title="Edit">✏️</button>
            <button className="icon-btn delete" onClick={() => handleDeleteTask(task)} title="Delete">🗑️</button>
          </>
        )} />
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="icon-btn" onClick={() => setEditModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleProjectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={projectForm.name || ''} onChange={e => setProjectForm({ ...projectForm, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={projectForm.description || ''} onChange={e => setProjectForm({ ...projectForm, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Owner</label>
                  <select className="form-select" value={projectForm.owner_id || ''} onChange={e => setProjectForm({ ...projectForm, owner_id: e.target.value })}>
                    {users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={projectForm.status || 'planning'} onChange={e => setProjectForm({ ...projectForm, status: e.target.value as ProjectUpdate['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={projectForm.start_date || ''} onChange={e => setProjectForm({ ...projectForm, start_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input type="date" className="form-input" value={projectForm.end_date || ''} onChange={e => setProjectForm({ ...projectForm, end_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {taskModalOpen && (
        <div className="modal-overlay" onClick={() => setTaskModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="icon-btn" onClick={() => setTaskModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleTaskSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input type="text" className="form-input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm({ ...taskForm, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={taskForm.assignee_id || ''} onChange={e => setTaskForm({ ...taskForm, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={taskForm.status || 'todo'} onChange={e => setTaskForm({ ...taskForm, status: e.target.value as TaskCreate['status'] })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={taskForm.priority || 'medium'} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value as TaskCreate['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={taskForm.due_date || ''} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setTaskModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !taskForm.title}>{saving ? 'Saving...' : editingTask ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}