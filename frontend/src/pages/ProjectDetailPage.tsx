import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_project, update_project, delete_project, list_tasks } from '../api-client';
import type { ProjectDetailResponse, ProjectUpdateRequest, TaskResponse, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<ProjectUpdateRequest>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [projectData, tasksData] = await Promise.all([
        get_project(id),
        list_tasks({ project_id: id, limit: 50 })
      ]);
      setProject(projectData);
      setTasks(tasksData.data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_project(id, editForm);
      setEditModalOpen(false);
      loadData();
      showToast('Project updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      navigate('/projects');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = () => {
    if (!project) return;
    setEditForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      color: project.color
    });
    setEditModalOpen(true);
  };
  const getStatusClass = (status: string) => `pill pill-${status.toLowerCase().replace('_', '-')}`;
  const getPriorityClass = (priority: string) => `pill pill-${priority.toLowerCase()}`;
  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };
  const taskColumns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusClass(String(value))}>{String(value)}</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={getPriorityClass(String(value))}>{String(value)}</span>
    },
    { key: 'assigned_to_name', header: 'Assignee', render: (value) => value || 'Unassigned' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value, row) => (
        <span className={row.is_overdue ? 'overdue-text' : ''}>
          {formatDate(value as string | null)}
        </span>
      )
    }
  ];
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }
  if (!project) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">❓</div>
        <div className="empty-state-title">Project not found</div>
        <button className="btn btn-primary" onClick={() => navigate('/projects')}>
          Back to Projects
        </button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="page-title">
              <span className="color-dot" style={{ background: project.color, width: '16px', height: '16px' }} />
              {project.name}
            </h1>
            <span className={getStatusClass(project.status)}>{project.status}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-secondary" onClick={openEditModal}>
            ✏️ Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            🗑️ Delete
          </button>
        </div>
      </div>
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon primary">📋</div>
          <div className="stat-card-value">{project.task_count}</div>
          <div className="stat-card-label">Total Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon info">📬</div>
          <div className="stat-card-value">{project.open_task_count}</div>
          <div className="stat-card-label">Open Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon success">✅</div>
          <div className="stat-card-value">{project.completed_task_count}</div>
          <div className="stat-card-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon danger">🚨</div>
          <div className="stat-card-value">{project.overdue_task_count}</div>
          <div className="stat-card-label">Overdue</div>
        </div>
      </div>
      {project.description && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="card-title">Description</h3>
          </div>
          <div className="card-body">
            <p>{project.description}</p>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Tasks in this Project</h3>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/tasks?project_id=' + project.id)}>
            View All →
          </button>
        </div>
        <DataTable<TaskResponse>
          data={tasks}
          columns={taskColumns}
          keyField="id"
          onRowClick={row => navigate(`/tasks/${row.id}`)}
          emptyMessage="No tasks in this project"
        />
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || 'ACTIVE'}
                    onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="form-input"
                    style={{ height: '46px', padding: '4px' }}
                    value={editForm.color || '#3B82F6'}
                    onChange={e => setEditForm(f => ({ ...f, color: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}
    </div>
  );
}