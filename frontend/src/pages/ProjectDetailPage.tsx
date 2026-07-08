import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_project, 
  get_project_components,
  update_project,
  get_team_members 
} from '../api-client';
import type { 
  ProjectResponse, 
  ComponentResponse,
  UpdateProjectRequest,
  TeamMemberResponse
} from '../types';
import { 
  PROJECT_STATUS_OPTIONS, 
  PROJECT_PRIORITY_OPTIONS,
  ProjectStatus,
  ProjectPriority
} from '../types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState<UpdateProjectRequest>({
    name: '',
    description: '',
    target_completion_date: '',
    budget: 0,
    status: 'planning',
    priority: 'medium',
    pm_id: null
  });
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const [projectData, componentsData, teamData] = await Promise.all([
        get_project(id),
        get_project_components(id),
        get_team_members({ is_active: true })
      ]);
      
      setProject(projectData);
      setComponents(componentsData);
      setTeamMembers(teamData);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setRunning(true);
    try {
      const updatedProject = await update_project(id, formData);
      setProject(updatedProject);
      setShowEditModal(false);
      setToast('Project updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const openEditModal = () => {
    if (!project) return;
    setFormData({
      name: project.name,
      description: project.description,
      target_completion_date: project.target_completion_date,
      budget: project.budget,
      status: project.status,
      priority: project.priority,
      pm_id: project.pm_id
    });
    setShowEditModal(true);
  };

  const componentColumns: Column<ComponentResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <button
          style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', textDecoration: 'underline' }}
          onClick={() => navigate(`/components/${row.id}`)}
        >
          {String(value)}
        </button>
      )
    },
    {
      key: 'component_type',
      header: 'Type',
      render: (value) => (
        <span className={`component-type-badge type-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`priority-badge priority-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'assignee_name',
      header: 'Assignee',
      render: (value) => value || 'Unassigned'
    },
    {
      key: 'estimated_hours',
      header: 'Est. Hours',
      render: (value) => value ? `${value}h` : '-'
    },
    {
      key: 'actual_hours',
      header: 'Actual Hours',
      render: (value) => value ? `${value}h` : '-'
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--color-danger)' }}>Project not found</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button className="btn btn-secondary back-button" onClick={() => navigate('/projects')}>
        ← Back to Projects
      </button>

      <div className="page-header">
        <h1 className="page-title">{project.name}</h1>
        <button className="btn btn-primary" onClick={openEditModal}>
          Edit Project
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">Description</div>
          <div className="detail-value">{project.description}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${project.status}`}>
              {project.status}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Priority</div>
          <div className="detail-value">
            <span className={`priority-badge priority-${project.priority}`}>
              {project.priority}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Project Manager</div>
          <div className="detail-value">{project.pm_name || 'Unassigned'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Target Completion</div>
          <div className="detail-value">{project.target_completion_date}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Budget</div>
          <div className="detail-value">${project.budget.toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Progress</div>
          <div className="detail-value">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${project.progress_percentage}%` }}
              />
              <div className="progress-text">{project.progress_percentage}%</div>
            </div>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Components</div>
          <div className="detail-value">{project.completed_components} of {project.component_count} completed</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(project.created_at).toLocaleDateString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Last Updated</div>
          <div className="detail-value">{new Date(project.updated_at).toLocaleDateString()}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Project Components</h2>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <DataTable 
            data={components}
            columns={componentColumns}
            emptyMessage="No components found for this project."
          />
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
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
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={running}
                >
                  {running ? 'Saving...' : 'Save'}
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