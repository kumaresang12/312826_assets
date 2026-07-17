import { useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import type {
  ProjectSummary,
  ProjectStatus,
  ProjectCreateRequest,
  ProjectUpdateRequest,
} from './types';
import { listProjects, createProject, updateProject, deleteProject } from './api-client';

// Helper to format date as "Mon DD, YYYY"
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Check if date is in the past
function isOverdue(dateStr: string | null, status: ProjectStatus): boolean {
  if (!dateStr || status === 'completed') return false;
  const date = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

// Get status display text
function getStatusDisplay(status: ProjectStatus): string {
  switch (status) {
    case 'planning': return 'Planning';
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'completed': return 'Completed';
    default: return status;
  }
}

// Avatar colors based on index
const avatarColors = [
  'member-avatar-0',
  'member-avatar-1',
  'member-avatar-2',
  'member-avatar-3',
];

interface CreateEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ProjectCreateRequest | ProjectUpdateRequest) => Promise<void>;
  project?: ProjectSummary | null;
  isLoading: boolean;
}

function CreateEditModal({ isOpen, onClose, onSubmit, project, isLoading }: CreateEditModalProps) {
  const [formData, setFormData] = useState<ProjectCreateRequest>({
    name: '',
    description: '',
    status: 'planning',
    due_date: null,
  });

  useEffect(() => {
    if (project) {
      setFormData({
        name: project.name,
        description: '',
        status: project.status,
        due_date: project.due_date,
      });
    } else {
      setFormData({
        name: '',
        description: '',
        status: 'planning',
        due_date: null,
      });
    }
  }, [project, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {project ? `Edit — ${project.name}` : 'Create new project'}
          </h2>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">
                Project name <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter project name"
                required
                maxLength={255}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the project (optional)"
                maxLength={2000}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ProjectStatus })}
              >
                <option value="planning">Planning</option>
                <option value="on_track">On track</option>
                <option value="at_risk">At risk</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due date</label>
              <input
                type="date"
                className="form-input"
                value={formData.due_date || ''}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value || null })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-cancel" onClick={onClose} disabled={isLoading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              {isLoading ? 'Saving...' : project ? 'Save changes' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProjectsListPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectSummary | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await listProjects();
      setProjects(response.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleOpenCreate = () => {
    setEditingProject(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (project: ProjectSummary) => {
    setEditingProject(project);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProject(null);
  };

  const handleSubmit = async (data: ProjectCreateRequest | ProjectUpdateRequest) => {
    setIsSubmitting(true);
    try {
      if (editingProject) {
        await updateProject(editingProject.id, data);
      } else {
        await createProject(data as ProjectCreateRequest);
      }
      handleCloseModal();
      await fetchProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (project: ProjectSummary) => {
    if (!window.confirm(`Delete project '${project.name}'? This will permanently remove all tasks and data.`)) {
      return;
    }
    try {
      await deleteProject(project.id);
      await fetchProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project');
    }
  };

  const renderSkeletonRows = () => (
    <>
      {[1, 2, 3, 4, 5].map((i) => (
        <tr key={i}>
          <td>
            <div className="loading-skeleton skeleton-cell" style={{ width: '200px' }} />
          </td>
          <td>
            <div className="loading-skeleton skeleton-cell" style={{ width: '80px' }} />
          </td>
          <td>
            <div className="loading-skeleton skeleton-cell" style={{ width: '100px' }} />
          </td>
          <td>
            <div className="loading-skeleton skeleton-cell" style={{ width: '80px' }} />
          </td>
          <td>
            <div className="loading-skeleton skeleton-cell" style={{ width: '60px' }} />
          </td>
          <td>
            <div className="loading-skeleton skeleton-cell" style={{ width: '160px' }} />
          </td>
          <td>
            <div className="loading-skeleton skeleton-cell" style={{ width: '80px' }} />
          </td>
        </tr>
      ))}
    </>
  );

  return (
    <div className="app">
      <header className="header">
        <h1 className="header-title">Projects</h1>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          + New project
        </button>
      </header>

      <main className="main-content">
        {error && (
          <div className="error-banner">
            <span className="error-banner-text">{error}</span>
            <button className="error-banner-btn" onClick={fetchProjects}>
              Retry
            </button>
          </div>
        )}

        {!isLoading && projects.length === 0 && !error ? (
          <div className="empty-state">
            <h2 className="empty-state-title">No projects yet</h2>
            <p className="empty-state-text">Create your first project to get started</p>
            <button className="btn btn-primary" onClick={handleOpenCreate}>
              + New project
            </button>
          </div>
        ) : (
          <div className="projects-table-container">
            <table className="projects-table">
              <thead>
                <tr>
                  <th>NAME</th>
                  <th>STATUS</th>
                  <th>DUE DATE</th>
                  <th>MEMBERS</th>
                  <th>TASKS</th>
                  <th>PROGRESS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  renderSkeletonRows()
                ) : (
                  <>
                    {projects.map((project) => (
                      <tr key={project.id}>
                        <td>
                          <div className="project-name-cell">
                            <div
                              className="project-icon"
                              style={{
                                backgroundColor:
                                  project.status === 'on_track'
                                    ? '#6366F1'
                                    : project.status === 'at_risk'
                                    ? '#F472B6'
                                    : project.status === 'completed'
                                    ? '#34D399'
                                    : '#FBBF24',
                              }}
                            />
                            <span className="project-name">{project.name}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`status-pill status-${project.status}`}>
                            {getStatusDisplay(project.status)}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`due-date ${
                              isOverdue(project.due_date, project.status) ? 'overdue' : ''
                            }`}
                          >
                            {formatDate(project.due_date)}
                          </span>
                        </td>
                        <td>
                          <div className="members-cell">
                            {project.members.slice(0, 3).map((member, index) => (
                              <div
                                key={member.id}
                                className={`member-avatar ${avatarColors[index % avatarColors.length]}`}
                                title={member.name}
                              >
                                {member.initials}
                              </div>
                            ))}
                            {project.members.length > 3 && (
                              <span className="members-more">
                                +{project.members.length - 3} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="tasks-cell">
                            {project.tasks_completed} / {project.tasks_total}
                          </span>
                        </td>
                        <td>
                          <div className="progress-cell">
                            <div className="progress-bar-container">
                              <div
                                className={`progress-bar-fill status-${project.status}`}
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                            <span className="progress-text">{project.progress}%</span>
                          </div>
                        </td>
                        <td>
                          <div className="actions-cell">
                            <button
                              className="action-link edit"
                              onClick={() => handleOpenEdit(project)}
                            >
                              Edit
                            </button>
                            <button
                              className="action-link delete"
                              onClick={() => handleDelete(project)}
                            >
                              Del
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    <tr className="add-project-row">
                      <td colSpan={7}>
                        <button className="add-project-btn" onClick={handleOpenCreate}>
                          + Add a project
                        </button>
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <CreateEditModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        project={editingProject}
        isLoading={isSubmitting}
      />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<ProjectsListPage />} />
    </Routes>
  );
}

export default App;