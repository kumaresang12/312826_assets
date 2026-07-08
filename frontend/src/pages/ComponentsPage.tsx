import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_components, 
  create_component, 
  update_component, 
  delete_component,
  get_projects,
  get_team_members 
} from '../api-client';
import type { 
  ComponentResponse, 
  ComponentListParams,
  CreateComponentRequest,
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

export default function ComponentsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ComponentListParams>(() => {
    const params = new URLSearchParams(location.search);
    return {
      project_id: params.get('project_id') || undefined,
      status: params.get('status') as ComponentStatus || undefined,
      priority: params.get('priority') ? Number(params.get('priority')) : undefined,
      assigned_to: params.get('assigned_to') || undefined,
      search: params.get('search') || undefined,
      page: 1,
      page_size: 20
    };
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [formData, setFormData] = useState<CreateComponentRequest>({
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
  const [running, setRunning] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);

  const loadComponents = async (params: ComponentListParams = filters) => {
    try {
      setLoading(true);
      const response = await get_components(params);
      setComponents(response.components);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await get_projects({ page_size: 100 });
      setProjects(response.projects);
    } catch (err) {
      console.error('Failed to load projects:', err);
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
    loadComponents();
    loadProjects();
    loadTeamMembers();
  }, []);

  useEffect(() => {
    loadComponents(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    const newFilters = { 
      ...filters, 
      [key]: value === '' || value === 'all' ? undefined : key === 'priority' ? Number(value) : value,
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
      const newComponent = await create_component(formData);
      setComponents([newComponent, ...components]);
      setShowCreateModal(false);
      setFormData({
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
      setToast('Component created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComponent) return;
    
    setRunning('edit');
    try {
      const updatedComponent = await update_component(editingComponent.id, formData as UpdateComponentRequest);
      setComponents(components.map(c => c.id === editingComponent.id ? updatedComponent : c));
      setEditingComponent(null);
      setToast('Component updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    
    setRunning(id);
    try {
      await delete_component(id);
      setComponents(components.filter(c => c.id !== id));
      setToast('Component deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleQuickUpdate = async (id: string, field: 'status' | 'priority', value: string | number) => {
    setRunning(id);
    try {
      const component = components.find(c => c.id === id);
      if (!component) return;
      
      const updateData = { ...component, [field]: value } as UpdateComponentRequest;
      const updatedComponent = await update_component(id, updateData);
      setComponents(components.map(c => c.id === id ? updatedComponent : c));
      setDropdownOpen(null);
      setToast(`Component ${field} updated`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const openEditModal = (component: ComponentResponse) => {
    setEditingComponent(component);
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
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingComponent(null);
    setFormData({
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
  };

  const columns: Column<ComponentResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => <strong>{String(value)}</strong>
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
              {COMPONENT_STATUS_OPTIONS.map(status => (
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
              {[1, 2, 3].map(priority => (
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
      key: 'project_name',
      header: 'Project'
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
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => navigate(`/components/${row.id}`)}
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
        <h1 className="page-title">Components</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => loadComponents()}
            disabled={loading}
          >
            ↻ Refresh
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Component
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select 
            className="select"
            value={filters.project_id || 'all'}
            onChange={(e) => handleFilterChange('project_id', e.target.value)}
          >
            <option value="all">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || 'all'}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="all">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(status => (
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
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select 
            className="select"
            value={filters.assigned_to || 'all'}
            onChange={(e) => handleFilterChange('assigned_to', e.target.value)}
          >
            <option value="all">All Assignees</option>
            {teamMembers.map(member => (
              <option key={member.id} value={member.id}>{member.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="search"
            className="input"
            placeholder="Search components..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>

      <DataTable 
        data={components}
        columns={columns}
        loading={loading}
        emptyMessage="No components found."
      />

      {(showCreateModal || editingComponent) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingComponent ? 'Edit Component' : 'Create Component'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={editingComponent ? handleEdit : handleCreate}>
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