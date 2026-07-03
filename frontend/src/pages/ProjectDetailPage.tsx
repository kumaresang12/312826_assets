import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_project,
  update_project,
  delete_project,
  get_project_tasks,
  create_task,
  update_task,
  delete_task
} from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type {
  ProjectResponse,
  ProjectUpdateRequest,
  TaskResponse,
  TaskCreateRequest,
  TaskUpdateRequest,
  TaskListParams,
  ProjectStatus,
  TaskStatus,
  TaskPriority
} from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [taskFilters, setTaskFilters] = useState<TaskListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const [showEditProjectModal, setShowEditProjectModal] = useState(false);
  const [projectForm, setProjectForm] = useState<ProjectUpdateRequest>({});
  const [projectSubmitting, setProjectSubmitting] = useState(false);

  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState<TaskCreateRequest>({ title: '', status: 'todo', priority: 'medium' });
  const [taskSubmitting, setTaskSubmitting] = useState(false);

  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [editTaskForm, setEditTaskForm] = useState<TaskUpdateRequest>({});

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        setLoading(true);
        const data = await get_project(id);
        setProject(data);
        setProjectForm({ name: data.name, description: data.description, status: data.status });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const loadTasks = async () => {
      try {
        setTasksLoading(true);
        const data = await get_project_tasks(id, taskFilters);
        setTasks(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setTasksLoading(false);
      }
    };
    loadTasks();
  }, [id, taskFilters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleUpdateProject = async () => {
    if (!id || !projectForm.name?.trim()) return;
    try {
      setProjectSubmitting(true);
      const updated = await update_project(id, projectForm);
      setProject(updated);
      setShowEditProjectModal(false);
      setToast('Project updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProjectSubmitting(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await delete_project(id);
      setToast('Project deleted');
      navigate('/projects');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateTask = async () => {
    if (!id || !taskForm.title.trim()) return;
    try {
      setTaskSubmitting(true);
      await create_task(id, taskForm);
      setShowCreateTaskModal(false);
      setTaskForm({ title: '', status: 'todo', priority: 'medium' });
      setToast('Task created successfully');
      const data = await get_project_tasks(id, taskFilters);
      setTasks(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setTaskSubmitting(false);
    }
  };

  const openEditTaskModal = (task: TaskResponse) => {
    setEditingTask(task);
    setEditTaskForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date
    });
    setShowEditTaskModal(true);
  };

  const handleUpdateTask = async () => {
    if (!editingTask || !id) return;
    try {
      setTaskSubmitting(true);
      await update_task(editingTask.id, editTaskForm);
      setShowEditTaskModal(false);
      setEditingTask(null);
      setToast('Task updated successfully');
      const data = await get_project_tasks(id, taskFilters);
      setTasks(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setTaskSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(taskId);
      setToast('Task deleted');
      const data = await get_project_tasks(id, taskFilters);
      setTasks(data);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  const taskColumns: Column<TaskResponse>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (value, row) => (
        <span className={row.is_overdue ? 'overdue-text' : ''}>{String(value)}</span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>{String(value).replace('_', ' ')}</span>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value, row) => (
        <span className={row.is_overdue ? 'overdue-text' : ''}>
          {value ? formatDate(String(value)) : '—'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-ghost" onClick={() => openEditTaskModal(row)}>
            ✏️
          </button>
          <button className="btn btn-sm btn-ghost" onClick={() => handleDeleteTask(row.id)}>
            🗑️
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: '32px', width: '40%', marginBottom: '16px' }} />
        <div className="skeleton" style={{ height: '20px', width: '60%', marginBottom: '24px' }} />
        <div className="skeleton" style={{ height: '200px' }} />
      </div>
    );
  }

  if (error || !project) {
    return <div className="card card-body">Error: {error || 'Project not found'}</div>;
  }

  return (
    <div>
      <div className="detail-header">
        <div className="detail-info">
          <h2 className="detail-title">{project.name}</h2>
          <div className="detail-meta">
            <span className={`badge badge-${project.status}`}>{project.status.replace('_', ' ')}</span>
            <span>Created: {formatDate(project.created_at)}</span>
            <span>Updated: {formatDate(project.updated_at)}</span>
            <span>Tasks: {project.task_count ?? 0}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/projects')}>
            ← Back
          </button>
          <button className="btn btn-secondary" onClick={() => setShowEditProjectModal(true)}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDeleteProject}>
            Delete
          </button>
        </div>
      </div>

      {project.description && <div className="detail-description">{project.description}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Tasks</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreateTaskModal(true)}>
            + Add Task
          </button>
        </div>
        <div className="filters-bar" style={{ padding: '16px', paddingBottom: 0 }}>
          <select
            className="filter-select"
            value={taskFilters.status || ''}
            onChange={(e) =>
              setTaskFilters((prev) => ({
                ...prev,
                status: e.target.value === '' ? undefined : (e.target.value as TaskStatus)
              }))
            }
          >
            <option value="">All Status</option>
            {TASK_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </select>
          <select
            className="filter-select"
            value={taskFilters.priority || ''}
            onChange={(e) =>
              setTaskFilters((prev) => ({
                ...prev,
                priority: e.target.value === '' ? undefined : (e.target.value as TaskPriority)
              }))
            }
          >
            <option value="">All Priority</option>
            {TASK_PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <DataTable<TaskResponse>
          data={tasks}
          columns={taskColumns}
          loading={tasksLoading}
          emptyMessage="No tasks in this project"
        />
        {tasks.length === 0 && !tasksLoading && (
          <div className="empty-state">
            <p className="empty-text">No tasks in this project</p>
            <button className="btn btn-primary" onClick={() => setShowCreateTaskModal(true)}>
              Add a task
            </button>
          </div>
        )}
      </div>

      {showEditProjectModal && (
        <div className="modal-overlay" onClick={() => setShowEditProjectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button className="modal-close" onClick={() => setShowEditProjectModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={projectForm.name || ''}
                  onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={projectForm.description || ''}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select
                  className="form-select"
                  value={projectForm.status || 'active'}
                  onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value as ProjectStatus })}
                >
                  {PROJECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditProjectModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleUpdateProject}
                disabled={projectSubmitting || !projectForm.name?.trim()}
              >
                {projectSubmitting ? <span className="spinner" /> : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateTaskModal && (
        <div className="modal-overlay" onClick={() => setShowCreateTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Task</h3>
              <button className="modal-close" onClick={() => setShowCreateTaskModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={taskForm.description || ''}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={taskForm.status || 'todo'}
                  onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}
                >
                  {TASK_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={taskForm.priority || 'medium'}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}
                >
                  {TASK_PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={taskForm.due_date || ''}
                  onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateTaskModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreateTask}
                disabled={taskSubmitting || !taskForm.title.trim()}
              >
                {taskSubmitting ? <span className="spinner" /> : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditTaskModal && editingTask && (
        <div className="modal-overlay" onClick={() => setShowEditTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Task</h3>
              <button className="modal-close" onClick={() => setShowEditTaskModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={editTaskForm.title || ''}
                  onChange={(e) => setEditTaskForm({ ...editTaskForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editTaskForm.description || ''}
                  onChange={(e) => setEditTaskForm({ ...editTaskForm, description: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select
                  className="form-select"
                  value={editTaskForm.status || 'todo'}
                  onChange={(e) => setEditTaskForm({ ...editTaskForm, status: e.target.value as TaskStatus })}
                >
                  {TASK_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select
                  className="form-select"
                  value={editTaskForm.priority || 'medium'}
                  onChange={(e) => setEditTaskForm({ ...editTaskForm, priority: e.target.value as TaskPriority })}
                >
                  {TASK_PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editTaskForm.due_date || ''}
                  onChange={(e) => setEditTaskForm({ ...editTaskForm, due_date: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditTaskModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleUpdateTask}
                disabled={taskSubmitting || !editTaskForm.title?.trim()}
              >
                {taskSubmitting ? <span className="spinner" /> : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}