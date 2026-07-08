import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_projects, 
  create_project, 
  update_project, 
  delete_project,
  get_team_members 
} from '../api-client';
import type { 
  ProjectResponse, 
  ProjectListParams,
  CreateProjectRequest,
  UpdateProjectRequest,
  TeamMemberResponse
} from '../types';
import { 
  PROJECT_STATUS_OPTIONS, 
  PROJECT_PRIORITY_OPTIONS,
  ProjectStatus,
  ProjectPriority
} from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>(() => {
    const params = new URLSearchParams(location.search);
    return {
      status: params.get('status') as ProjectStatus || undefined,
      priority: params.get('priority') as ProjectPriority || undefined,
      search: params.get('search') || undefined,
      page: 1,
      page_size: 20
    };
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [formData, setFormData] = useState<CreateProjectRequest>({
    name: '',
    description: '',
    target_completion_date: '',
    budget: 0,
    status: 'planning',
    priority: 'medium',
    pm_id: null
  });
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);

  const loadProjects = async (params: ProjectListParams = filters) => {
    try {
      setLoading(true);
      const response = await get_projects(params);
      setProjects(response.projects);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const members = await get_team_members({ is_active: true });
      setTeamMembers(members);
    } catch (err) {
      console.error('Failed to load team members:', err);
    }
  };

  useEffect(() => {
    loadProjects();
    loadTeamMembers();
  }, []);

  useEffect(() => {
    loadProjects(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    const newFilters = { 
      ...filters, 
      [key]: value === '' || value === 'all' ? undefined : value,
      page: 1
    };
    setFilters(newFilters);
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce);
    }
    
    const timeout = setTimeout(() => {
      handleFilterChange('search', value);
    }, 300);
    
    setSearchDebounce(timeout);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning('create');
    try {
      const newProject = await create_project(formData);
      setProjects([newProject, ...projects]);
      setShowCreateModal(false);
      setFormData({
        name: '',
        description: '',
        target_completion_date: '',
        budget: 0,
        status: 'planning',
        priority: 'medium',
        pm_id: null
      });
      setToast('Project created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    
    setRunning('edit');
    try {
      const updatedProject = await update_project(editingProject.id, formData as UpdateProjectRequest);
      setProjects(projects.map(p => p.id === editingProject.id ? updatedProject : p));
      setEditingProject(null);
      setToast('Project updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    
    setRunning(id);
    try {
      await delete_project(id);
      setProjects(projects.filter(p => p.id !== id));
      setToast('Project deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleQuickUpdate = async (id: string, field: 'status' | 'priority', value: string) => {
    setRunning(id);
    try {
      const project = projects.find(p => p.id === id);
      if (!project) return;
      
      const updateData = { ...project, [field]: value } as UpdateProjectRequest;
      const updatedProject = await update_project(id, updateData);
      setProjects(projects.map(p => p.id === id ? updatedProject : p));
      setDropdownOpen(null);
      setToast(`Project ${field} updated`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      description: project.description,
      target_completion_date: project.target_completion_date,
      budget: project.budget,
      status: project.status,
      priority: project.priority,
      pm_id: project.pm_id
    });
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingProject(null);
    setFormData({
      name: '',
      description: '',
      target_completion_date: '',
      budget: 0,
      status: 'planning',
      priority: 'medium',
      pm_id: null
    });
  };

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <button 
            className={`status-pill status-${value}`}
            onClick={() => setDropdownOpen(dropdownOpen === `status-${row.id}` ? null : `status-${row.id}`)}
            disabled={running === row.id}
          >
            {running === row.id ? 'Updating...' : String(value)}
          </button>
          {dropdownOpen === `status-${row.id}` && (
            <div className="dropdown-content">
              {PROJECT_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleQuickUpdate(row.id, 'status', status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value, row) => (
        <div className="dropdown">
          <button 
            className={`priority-badge priority-${value}`}
            onClick={() => setDropdownOpen(dropdownOpen === `priority-${row.id}` ? null : `priority-${row.id}`)}
            disabled={running === row.id}
          >
            {running === row.id ? 'Updating...' : String(value)}
          </button>
          {dropdownOpen === `priority-${row.id}` && (
            <div className="dropdown-content">
              {PROJECT_PRIORITY_OPTIONS.map(priority => (
                <button
                  key={priority}
                  className="dropdown-item"
                  onClick={() => handleQuickUpdate(row.id, 'priority', priority)}
                >
                  {priority}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'pm_name',
      header: 'PM',
      render: (value) => value || 'Unassigned'
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div style={{ minWidth: '100px' }}>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${Number(value)}%` }}
            />
            <div className="progress-text">{Number(value)}%</div>
          </div>
        </div>
      )
    },
    {
      key: 'target_completion_date',
      header: 'Target Date'
    },
    {
      key: 'budget',
      header: 'Budget',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => navigate(`/projects/${row.id}`)}
          >
            View Details
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-danger btn-sm"
            onClick={() => handleDelete(row.id)}
            disabled={running === row.id}
          >
            {running === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => loadProjects()}
            disabled={loading}
          >
            ↻ Refresh
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Project
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || 'all'}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="all">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select 
            className="select"
            value={filters.priority || 'all'}
            onChange={(e) => handleFilterChange('priority', e.target.value)}
          >
            <option value="all">All Priorities</option>
            {PROJECT_PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="search"
            className="input"
            placeholder="Search projects..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>

      <DataTable 
        data={projects}
        columns={columns}
        loading={loading}
        emptyMessage="No projects found."
      />

      {(showCreateModal || editingProject) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingProject ? 'Edit Project' : 'Create Project'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={editingProject ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description <span className="required">*</span></label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Completion Date <span className="required">*</span></label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.target_completion_date}
                    onChange={(e) => setFormData({ ...formData, target_completion_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Budget <span className="required">*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as ProjectStatus })}
                    required
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as ProjectPriority })}
                    required
                  >
                    {PROJECT_PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project Manager</label>
                  <select
                    className="form-select"
                    value={formData.pm_id || ''}
                    onChange={(e) => setFormData({ ...formData, pm_id: e.target.value || null })}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.filter(m => m.role === 'pm').map(member => (
                      <option key={member.id} value={member.id}>{member.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={running === 'create' || running === 'edit'}
                >
                  {running === 'create' || running === 'edit' ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}