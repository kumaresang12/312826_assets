import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, delete_task, update_task_status, list_task_assignments, create_task_assignment, delete_task_assignment, list_task_watchers, add_task_watcher, remove_task_watcher, list_task_dependencies, add_task_dependency, remove_task_dependency, list_task_activity, list_users } from '../api-client';
import type { TaskDetail, TaskUpdate, TaskAssignment, TaskWatcher, TaskDependency, ActivityLog, User, TaskStatusUpdate, TaskAssignmentCreate, TaskWatcherAdd, TaskDependencyAdd } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const [watchers, setWatchers] = useState<TaskWatcher[]>([]);
  const [dependencies, setDependencies] = useState<TaskDependency[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const currentUserId = 'current-user-id';
  useEffect(() => {
    if (!taskId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [taskData, assignmentsData, watchersData, depsData, activityData, usersData] = await Promise.all([
          get_task(taskId),
          list_task_assignments(taskId),
          list_task_watchers(taskId),
          list_task_dependencies(taskId),
          list_task_activity(taskId),
          list_users()
        ]);
        setTask(taskData);
        setAssignments(assignmentsData.items);
        setWatchers(watchersData.items);
        setDependencies(depsData.items);
        setActivity(activityData.items);
        setUsers(usersData.items);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [taskId]);
  const handleEdit = () => {
    if (!task) return;
    setEditForm({ title: task.title, description: task.description, status: task.status, priority: task.priority, due_date: task.due_date || undefined });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!taskId) return;
    try {
      const updated = await update_task(taskId, editForm);
      setTask({ ...task!, ...updated });
      setEditModal(false);
      setToast('Task updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!taskId || !window.confirm('Delete this task?')) return;
    try {
      await delete_task(taskId);
      navigate('/tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (status: string) => {
    if (!taskId) return;
    try {
      const data: TaskStatusUpdate = { status: status as TaskStatusUpdate['status'] };
      const updated = await update_task_status(taskId, data);
      setTask({ ...task!, ...updated });
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAddAssignment = async (userId: string) => {
    if (!taskId) return;
    try {
      const data: TaskAssignmentCreate = { user_id: userId, assigned_by_id: currentUserId };
      const newAssignment = await create_task_assignment(taskId, data);
      setAssignments([...assignments, newAssignment]);
      setToast('Assignment added');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveAssignment = async (assignmentId: string) => {
    if (!taskId) return;
    try {
      await delete_task_assignment(taskId, assignmentId);
      setAssignments(assignments.filter(a => a.id !== assignmentId));
      setToast('Assignment removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAddWatcher = async (userId: string) => {
    if (!taskId) return;
    try {
      const data: TaskWatcherAdd = { user_id: userId };
      const newWatcher = await add_task_watcher(taskId, data);
      setWatchers([...watchers, newWatcher]);
      setToast('Watcher added');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveWatcher = async (watcherId: string) => {
    if (!taskId) return;
    try {
      await remove_task_watcher(taskId, watcherId);
      setWatchers(watchers.filter(w => w.id !== watcherId));
      setToast('Watcher removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAddDependency = async (depTaskId: string, type: string) => {
    if (!taskId) return;
    try {
      const data: TaskDependencyAdd = { depends_on_task_id: depTaskId, dependency_type: type as TaskDependencyAdd['dependency_type'] };
      const newDep = await add_task_dependency(taskId, data);
      setDependencies([...dependencies, newDep]);
      setToast('Dependency added');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveDependency = async (depId: string) => {
    if (!taskId) return;
    try {
      await remove_task_dependency(taskId, depId);
      setDependencies(dependencies.filter(d => d.id !== depId));
      setToast('Dependency removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!task) return <div className="empty">Task not found.</div>;
  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1>{task.title}</h1>
        <div className="actions">
          <button onClick={() => navigate(-1)}>Back</button>
          <button onClick={handleEdit}>Edit</button>
          <button className="danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Details</h3>
          <p><strong>Status:</strong> {task.status}</p>
          <p><strong>Priority:</strong> {task.priority}</p>
          <p><strong>Due Date:</strong> {task.due_date || 'Not set'}</p>
          <p><strong>Description:</strong> {task.description || 'No description'}</p>
          <p><strong>Project ID:</strong> {task.project_id || 'N/A'}</p>
          <p><strong>Created:</strong> {new Date(task.created_at).toLocaleString()}</p>
          <div className="status-actions">
            <label>Change Status:</label>
            <select value={task.status} onChange={(e) => handleStatusChange(e.target.value)}>
              {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="detail-section">
          <h3>Assignments</h3>
          <ul>{assignments.map(a => <li key={a.id}>{a.user_id} <button onClick={() => handleRemoveAssignment(a.id)}>Remove</button></li>)}</ul>
          <select onChange={(e) => { if (e.target.value) handleAddAssignment(e.target.value); e.target.value = ''; }}>
            <option value="">Add assignee...</option>
            {users.filter(u => !assignments.some(a => a.user_id === u.id)).map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="detail-section">
          <h3>Watchers</h3>
          <ul>{watchers.map(w => <li key={w.id}>{w.user_id} <button onClick={() => handleRemoveWatcher(w.id)}>Remove</button></li>)}</ul>
          <select onChange={(e) => { if (e.target.value) handleAddWatcher(e.target.value); e.target.value = ''; }}>
            <option value="">Add watcher...</option>
            {users.filter(u => !watchers.some(w => w.user_id === u.id)).map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="detail-section">
          <h3>Dependencies</h3>
          <ul>{dependencies.map(d => <li key={d.id}>{d.depends_on_task_id} ({d.dependency_type}) <button onClick={() => handleRemoveDependency(d.id)}>Remove</button></li>)}</ul>
        </div>
        <div className="detail-section">
          <h3>Activity</h3>
          <ul className="activity-list">{activity.map(a => <li key={a.id}><span className="activity-time">{new Date(a.created_at).toLocaleString()}</span> - {a.action}</li>)}</ul>
        </div>
        <div className="detail-section">
          <button onClick={() => navigate(`/tasks/${taskId}/comments`)}>View Comments</button>
          <button onClick={() => navigate(`/tasks/${taskId}/attachments`)}>View Attachments</button>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Edit Task</h2>
            <label>Title<input value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></label>
            <label>Description<textarea value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></label>
            <label>Status<select value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskUpdate['status'] })}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></label>
            <label>Priority<select value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as TaskUpdate['priority'] })}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></label>
            <label>Due Date<input type="date" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value || undefined })} /></label>
            <div className="modal-actions">
              <button onClick={() => setEditModal(false)}>Cancel</button>
              <button onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}