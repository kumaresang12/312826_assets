import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getProjects, deleteProject } from '../api-client';
import type { Project, ProjectsSummary, ProjectStatus } from '../types';

interface ConfirmDialogProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ title, message, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog" onClick={e => e.stopPropagation()}>
        <h2 className="dialog-title">{title}</h2>
        <p className="dialog-message">{message}</p>
        <div className="dialog-actions">
          <button className="btn btn-secondary btn-md" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger btn-md" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function getStatusClass(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return 'on-track';
    case 'at_risk': return 'at-risk';
    case 'overdue': return 'overdue';
    case 'planning': return 'planning';
    default: return '';
  }
}

function getStatusLabel(status: ProjectStatus): string {
  switch (status) {
    case 'on_track': return 'On track';
    case 'at_risk': return 'At risk';
    case 'overdue': return 'Overdue';
    case 'planning': return 'Planning';
    default: return status;
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export default function ProjectsList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<ProjectsSummary | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const loadProjects = useCallback(async (searchTerm?: string) => {
    try {
      const response = await getProjects(searchTerm);
      setProjects(response.data);
      setSummary(response.meta);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      loadProjects(search || undefined);
    }, 300);
    return () => clearTimeout(debounce);
  }, [search, loadProjects]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProject(deleteTarget.id);
      setDeleteTarget(null);
      loadProjects(search || undefined);
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  };

  const isOverdue = (project: Project) => {
    return project.status === 'at_risk' || project.status === 'overdue';
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Projects</h1>
        </div>
        <div className="page-header-right">
          <div className="search-input">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="🔍 Search projects…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button 
            className="btn btn-primary btn-md"
            onClick={() => navigate('/projects/new')}
          >
            + New project
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="data-table-container">
          {loading ? (
            <div className="loading">
              <div className="loading-spinner" />
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '25%' }}>NAME</th>
                  <th style={{ width: '10%' }}>STATUS</th>
                  <th style={{ width: '12%' }}>DUE DATE</th>
                  <th style={{ width: '15%' }}>MEMBERS</th>
                  <th style={{ width: '10%' }}>TASKS</th>
                  <th style={{ width: '15%' }}>PROGRESS</th>
                  <th style={{ width: '13%' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <div className="flex items-center gap-sm">
                        <div 
                          className="project-dot" 
                          style={{ backgroundColor: project.members[0]?.avatar_color || '#6366F1' }}
                        />
                        <span>{project.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${getStatusClass(project.status)}`}>
                        {getStatusLabel(project.status)}
                      </span>
                    </td>
                    <td style={{ color: isOverdue(project) ? '#EF4444' : '#374151' }}>
                      {formatDate(project.due_date)}
                    </td>
                    <td>
                      <div className="avatar-stack">
                        {project.members.slice(0, 3).map((member, idx) => (
                          <div 
                            key={member.id}
                            className="avatar avatar-xs"
                            style={{ 
                              backgroundColor: member.avatar_color,
                              zIndex: 10 - idx 
                            }}
                            title={member.name}
                          >
                            {member.initials}
                          </div>
                        ))}
                        {project.members.length > 3 && (
                          <div className="avatar avatar-xs avatar-overflow">
                            +{project.members.length - 3}
                          </div>
                        )}
                      </div>
                    </td>
                    <td style={{ color: '#6B7280' }}>
                      {project.task_stats.completed} / {project.task_stats.total}
                    </td>
                    <td>
                      <div className="progress-bar">
                        <div className="progress-bar-track">
                          <div 
                            className="progress-bar-fill"
                            style={{ 
                              width: `${project.progress}%`,
                              backgroundColor: project.status === 'overdue' ? '#EF4444' : 
                                project.status === 'at_risk' ? '#F472B6' : '#6366F1'
                            }}
                          />
                        </div>
                        <span className="progress-bar-value">{project.progress}%</span>
                      </div>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <span 
                          className="action-link edit"
                          onClick={() => navigate(`/projects/${project.id}/edit`)}
                        >
                          Edit
                        </span>
                        <span 
                          className="action-link delete"
                          onClick={() => setDeleteTarget(project)}
                        >
                          Delete
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr 
                  className="add-row"
                  onClick={() => navigate('/projects/new')}
                >
                  <td colSpan={7}>+ Add a project</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>

      {summary && (
        <div className="summary-footer">
          <div className="summary-item">
            <span className="summary-label">Total projects</span>
            <span className="summary-value">{summary.total_projects}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">On track</span>
            <span className="summary-value on-track">{summary.on_track}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">At risk</span>
            <span className="summary-value at-risk">{summary.at_risk}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Planning</span>
            <span className="summary-value planning">{summary.planning}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Overdue</span>
            <span className="summary-value overdue">{summary.overdue}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Total tasks</span>
            <span className="summary-value primary">{summary.total_tasks}</span>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Project"
          message={`Are you sure you want to delete "${deleteTarget.name}"? This will permanently remove all tasks and data associated with this project.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
