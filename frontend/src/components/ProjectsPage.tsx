import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import type { Project, ProjectStats } from '../types';
import { getProjects, getProjectStats, deleteProject } from '../api-client';
import ConfirmModal from './ConfirmModal';

// Status display mapping
const statusDisplay: Record<string, string> = {
  on_track: 'On track',
  at_risk: 'At risk',
  overdue: 'Overdue',
  planning: 'Planning',
};

// Project color based on status or index
const projectColors = [
  '#6366F1', '#F472B6', '#34D399', '#FBBF24', '#60A5FA',
  '#A78BFA', '#F97316', '#10B981', '#EF4444', '#8B5CF6',
];

function getProjectColor(project: Project): string {
  // Use a consistent color based on project name hash
  const hash = project.name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return projectColors[hash % projectColors.length];
}

function getProgressColor(project: Project): string {
  if (project.status === 'at_risk') return '#F472B6';
  if (project.status === 'overdue') return '#EF4444';
  if (project.status === 'planning') return '#FBBF24';
  return '#6366F1';
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  async function loadData() {
    try {
      const [projectsData, statsData] = await Promise.all([
        getProjects(),
        getProjectStats(),
      ]);
      setProjects(projectsData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadProjects() {
    try {
      const projectsData = await getProjects(search || undefined);
      setProjects(projectsData);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  }

  async function handleDelete() {
    if (!projectToDelete) return;
    try {
      await deleteProject(projectToDelete.id);
      setDeleteModalOpen(false);
      setProjectToDelete(null);
      loadData();
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }

  function openDeleteModal(project: Project) {
    setProjectToDelete(project);
    setDeleteModalOpen(true);
  }

  if (loading) {
    return <div className="loading-state">Loading...</div>;
  }

  return (
    <>
      {/* Header */}
      <header className="page-header">
        <h1 className="page-title">Projects</h1>
        <div className="page-actions">
          <div className="search-input">
            <Search size={12} className="search-icon" />
            <input
              type="text"
              placeholder="🔍 Search projects…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Link to="/projects/new" className="btn btn-primary">
            + New project
          </Link>
        </div>
      </header>

      {/* Table */}
      <div className="data-table-container">
        {/* Table Header */}
        <div
          className="data-table-header"
          style={{
            gridTemplateColumns: '280px 90px 100px 120px 80px 150px 120px',
          }}
        >
          <div className="data-table-header-cell">NAME</div>
          <div className="data-table-header-cell">STATUS</div>
          <div className="data-table-header-cell">DUE DATE</div>
          <div className="data-table-header-cell">MEMBERS</div>
          <div className="data-table-header-cell">TASKS</div>
          <div className="data-table-header-cell">PROGRESS</div>
          <div className="data-table-header-cell">ACTIONS</div>
        </div>

        {/* Table Body */}
        <div className="data-table-body">
          {projects.map((project) => {
            const isOverdue = project.status === 'overdue' || project.status === 'at_risk';
            return (
              <div
                key={project.id}
                className="data-table-row"
                style={{
                  gridTemplateColumns: '280px 90px 100px 120px 80px 150px 120px',
                }}
              >
                {/* Name */}
                <div className="data-table-cell">
                  <div className="project-name-cell">
                    <div
                      className="project-color-dot"
                      style={{ backgroundColor: getProjectColor(project) }}
                    />
                    {project.name}
                  </div>
                </div>

                {/* Status */}
                <div className="data-table-cell">
                  <span className={`status-badge ${project.status}`}>
                    {statusDisplay[project.status]}
                  </span>
                </div>

                {/* Due Date */}
                <div className={`data-table-cell date ${isOverdue ? 'overdue' : ''}`}>
                  {formatDate(project.due_date)}
                </div>

                {/* Members */}
                <div className="data-table-cell">
                  <div className="member-avatars">
                    {project.members.slice(0, 3).map((member) => (
                      <div
                        key={member.id}
                        className="member-avatar"
                        style={{ backgroundColor: member.avatar_color }}
                        title={member.full_name}
                      >
                        {member.initials}
                      </div>
                    ))}
                    {project.members.length > 3 && (
                      <div className="member-avatar-overflow">
                        +{project.members.length - 3}
                      </div>
                    )}
                  </div>
                </div>

                {/* Tasks */}
                <div className="data-table-cell muted">
                  {project.task_stats.completed} / {project.task_stats.total}
                </div>

                {/* Progress */}
                <div className="data-table-cell">
                  <div className="progress-cell">
                    <div className="progress-bar">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${project.progress}%`,
                          backgroundColor: getProgressColor(project),
                        }}
                      />
                    </div>
                    <span className="progress-text">{project.progress}%</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="data-table-cell actions">
                  <button
                    className="btn-text primary"
                    onClick={() => navigate(`/projects/${project.id}/edit`)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn-text danger"
                    onClick={() => openDeleteModal(project)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add project row */}
          <div className="data-table-empty-row">
            + Add a project
          </div>
        </div>
      </div>

      {/* Stats Footer */}
      {stats && (
        <footer className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total projects</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">On track</span>
            <span className="stat-value on_track">{stats.on_track}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">At risk</span>
            <span className="stat-value at_risk">{stats.at_risk}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Planning</span>
            <span className="stat-value planning">{stats.planning}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Overdue</span>
            <span className="stat-value overdue">{stats.overdue}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value primary">{stats.total_tasks}</span>
          </div>
        </footer>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete Project"
        message={`Are you sure you want to delete "${projectToDelete?.name}"? This will permanently remove all tasks and data.`}
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteModalOpen(false);
          setProjectToDelete(null);
        }}
      />
    </>
  );
}
