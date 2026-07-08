import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  get_component, 
  update_component,
  get_projects,
  get_team_members 
} from '../api-client';
import type { 
  ComponentResponse,
  UpdateComponentRequest,
  ProjectResponse,
  TeamMemberResponse
} from '../types';
import { 
  COMPONENT_STATUS_OPTIONS, 
  COMPONENT_TYPE_OPTIONS,
  ComponentStatus,
  ComponentType
} from '../types';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState<UpdateComponentRequest>({
    project_id: '',
    name: '',
    description: null,
    component_type: 'ui_component',
    priority: 2,
    status: 'not_started',
    assigned_to: null,
    estimated_hours: null,
    actual_hours: null,
    react_path: null,
    angular_path: null
  });
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const loadData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const [componentData, projectsData, teamData] = await Promise.all([
        get_component(id),
        get_projects({ page_size: 100 }),
        get_team_members({ is_active: true })
      ]);
      
      setComponent(componentData);
      setProjects(projectsData.projects);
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
      const updatedComponent = await update_component(id, formData);
      setComponent(updatedComponent);
      setShowEditModal(false);
      setToast('Component updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const openEditModal = () => {
    if (!component) return;
    setFormData({
      project_id: component.project_id,
      name: component.name,
      description: component.description,
      component_type: component.component_type,
      priority: component.priority,
      status: component.status,
      assigned_to: component.assigned_to,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      react_path: component.react_path,
      angular_path: component.angular_path
    });
    setShowEditModal(true);
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!component) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--color-danger)' }}>Component not found</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button className="btn btn-secondary back-button" onClick={() => navigate('/components')}>
        ← Back to Components
      </button>

      <div className="page-header">
        <h1 className="page-title">{component.name}</h1>
        <button className="btn btn-primary" onClick={openEditModal}>
          Edit Component
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">Description</div>
          <div className="detail-value">{component.description || 'No description'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Project</div>
          <div className="detail-value">
            <button
              style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', textDecoration: 'underline' }}
              onClick={() => navigate(`/projects/${component.project_id}`)}
            >
              {component.project_name}
            </button>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Type</div>
          <div className="detail-value">
            <span className={`component-type-badge type-${component.component_type}`}>
              {component.component_type}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${component.status}`}>
              {component.status}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Priority</div>
          <div className="detail-value">
            <span className={`priority-badge priority-${component.priority}`}>
              {component.priority}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Assignee</div>
          <div className="detail-value">{component.assignee_name || 'Unassigned'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Estimated Hours</div>
          <div className="detail-value">{component.estimated_hours ? `${component.estimated_hours}h` : 'Not estimated'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Actual Hours</div>
          <div className="detail-value">{component.actual_hours ? `${component.actual_hours}h` : 'Not tracked'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">React Path</div>
          <div className="detail-value">{component.react_path || 'Not specified'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Angular Path</div>
          <div className="detail-value">{component.angular_path || 'Not specified'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(component.created_at).toLocaleDateString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Last Updated</div>
          <div className="detail-value">{new Date(component.updated_at).toLocaleDateString()}</div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.project_id}
                    onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                    required
                  >
                    <option value="">Select Project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>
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
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.component_type}
                    onChange={(e) => setFormData({ ...formData, component_type: e.target.value as ComponentType })}
                    required
                  >
                    {COMPONENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: Number(e.target.value) })}
                    required
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as ComponentStatus })}
                    required
                  >
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-select"
                    value={formData.assigned_to || ''}
                    onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value || null })}
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map(member => (
                      <option key={member.id} value={member.id}>{member.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={formData.estimated_hours || ''}
                    onChange={(e) => setFormData({ ...formData, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={formData.actual_hours || ''}
                    onChange={(e) => setFormData({ ...formData, actual_hours: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.react_path || ''}
                    onChange={(e) => setFormData({ ...formData, react_path: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.angular_path || ''}
                    onChange={(e) => setFormData({ ...formData, angular_path: e.target.value || null })}
                  />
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