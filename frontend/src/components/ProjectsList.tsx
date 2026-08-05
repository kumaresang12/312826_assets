import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { getProjects, getProjectsSummary, deleteProject } from '../api-client';
import type { Project, ProjectsSummary, ProjectStatus } from '../types';

type SortField = 'name' | 'status' | 'due_date' | 'progress';
type SortDir = 'asc' | 'desc';

function getStatusBadgeClass(status: ProjectStatus): string {
  switch (status) {
    case 'On track':
      return 'badge-success';
    case 'At risk':
      return 'badge-warning';
    case 'Planning':
      return 'badge-info';
    case 'Overdue':
      return 'badge-danger';
    default:
      return 'badge-gray';
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ProjectsList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [summary, setSummary] = useState<ProjectsSummary | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    setLoading(true);
    try {
      const [projectsData, summaryData] = await Promise.all([
        getProjects(search || undefined),
        getProjectsSummary(),
      ]);
      setProjects(projectsData);
      setSummary(summaryData);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  function sortedProjects(): Project[] {
    return [...projects].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
        case 'status':
          cmp = a.status.localeCompare(b.status);
          break;
        case 'due_date':
          cmp = (a.due_date || '').localeCompare(b.due_date || '');
          break;
        case 'progress':
          cmp = a.progress - b.progress;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }

  async function handleDelete(id: string) {
    try {
      await deleteProject(id);
      setDeleteConfirm(null);
      loadData();
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Projects</h1>
            <p className="page-subtitle">Manage your projects and track progress</p>
          </div>
          <Link to="/projects/new" className="btn btn-primary">
            <Plus size={16} />
            New project
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="search-input-wrapper" style={{ width: '300px' }}>
            <Search />
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search projects…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort('name')}>
                  Name <SortIcon field="name" />
                </th>
                <th className="sortable" onClick={() => handleSort('status')}>
                  Status <SortIcon field="status" />
                </th>
                <th className="sortable" onClick={() => handleSort('due_date')}>
                  Due Date <SortIcon field="due_date" />
                </th>
                <th>Members</th>
                <th>Tasks</th>
                <th className="sortable" onClick={() => handleSort('progress')}>
                  Progress <SortIcon field="progress" />
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem' }}>
                    <span className="loading-spinner"></span>
                  </td>
                </tr>
              ) : sortedProjects().length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-gray-500)' }}>
                    No projects found
                  </td>
                </tr>
              ) : (
                sortedProjects().map((project) => (
                  <tr key={project.id}>
                    <td>
                      <Link 
                        to={`/projects/${project.id}`} 
                        style={{ color: 'var(--color-gray-900)', fontWeight: 500, textDecoration: 'none' }}
                      >
                        {project.name}
                      </Link>
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(project.status)}`}>
                        {project.status}
                      </span>
                    </td>
                    <td>{formatDate(project.due_date)}</td>
                    <td>
                      <div className="avatar-group">
                        {project.members.slice(0, 3).map((member) => (
                          <div
                            key={member.id}
                            className="avatar avatar-sm"
                            style={{ backgroundColor: member.color }}
                            title={member.name}
                          >
                            {member.initials}
                          </div>
                        ))}
                        {project.members.length > 3 && (
                          <div className="avatar-overflow">+{project.members.length - 3}</div>
                        )}
                      </div>
                    </td>
                    <td>{project.completed_tasks} / {project.total_tasks}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <div className="progress-bar" style={{ width: '80px' }}>
                          <div
                            className={`progress-bar-fill ${project.progress >= 80 ? 'success' : project.progress >= 40 ? '' : 'warning'}`}
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
                          {project.progress}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => navigate(`/projects/${project.id}/edit`)}
                        >
                          <Edit size={14} />
                          Edit
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--color-danger)' }}
                          onClick={() => setDeleteConfirm(project.id)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div
            className="table-add-row"
            onClick={() => navigate('/projects/new')}
            style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}
          >
            <Plus size={16} />
            Add a project
          </div>
        </div>

        {summary && (
          <div className="table-footer">
            <span>
              Total projects: <strong>{summary.total}</strong> • 
              {summary.on_track} on track • 
              {summary.at_risk} at risk • 
              {summary.planning} planning • 
              {summary.overdue} overdue
            </span>
            <span>Total tasks: <strong>{summary.total_tasks}</strong></span>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Delete Project</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>×</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete this project? This action cannot be undone and will remove all associated tasks.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
