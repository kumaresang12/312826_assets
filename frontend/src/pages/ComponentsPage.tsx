import { useState, useEffect } from 'react';
import { get_components, get_migration_projects, create_component, update_component, delete_component } from '../api-client';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import type { ComponentResponse, ComponentListParams, CreateComponentInput, UpdateComponentInput, MigrationProjectResponse, ComponentStatus, Complexity } from '../types';
import DataTable, { type Column } from '../components/DataTable';

export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [projects, setProjects] = useState<MigrationProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateComponentInput>({
    project_id: '',
    name: '',
    angular_file_path: '',
    complexity: 'medium',
    estimated_hours: 8
  });
  const [editForm, setEditForm] = useState<UpdateComponentInput | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadComponents = async (params: ComponentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_components(params);
      setComponents(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await get_migration_projects();
      setProjects(response.items);
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  useEffect(() => {
    loadComponents(filters);
  }, [filters]);

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300));
  };

  const handleProjectFilter = (projectId: string) => {
    setFilters(prev => ({ 
      ...prev, 
      project_id: projectId || undefined 
    }));
  };

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ 
      ...prev, 
      status: status ? status as ComponentStatus : undefined 
    }));
  };

  const handleComplexityFilter = (complexity: string) => {
    setFilters(prev => ({ 
      ...prev, 
      complexity: complexity ? complexity as Complexity : undefined 
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newComponent = await create_component(createForm);
      setComponents(prev => [newComponent, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        project_id: '',
        name: '',
        angular_file_path: '',
        complexity: 'medium',
        estimated_hours: 8
      });
      setToast('Component created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComponent || !editForm) return;
    
    try {
      const updatedComponent = await update_component(editingComponent.id, editForm);
      setComponents(prev => prev.map(c => c.id === editingComponent.id ? updatedComponent : c));
      setShowEditModal(false);
      setEditingComponent(null);
      setEditForm(null);
      setToast('Component updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (component: ComponentResponse) => {
    if (!window.confirm(`Delete component "${component.name}"?`)) return;
    
    try {
      await delete_component(component.id);
      setComponents(prev => prev.filter(c => c.id !== component.id));
      setToast('Component deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (component: ComponentResponse, newStatus: ComponentStatus) => {
    try {
      const updatedComponent = await update_component(component.id, {
        project_id: component.project_id,
        name: component.name,
        angular_file_path: component.angular_file_path,
        react_file_path: component.react_file_path,
        complexity: component.complexity,
        estimated_hours: component.estimated_hours,
        actual_hours: component.actual_hours,
        status: newStatus,
        assignee: component.assignee,
        notes: component.notes
      });
      setComponents(prev => prev.map(c => c.id === component.id ? updatedComponent : c));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (component: ComponentResponse) => {
    setEditingComponent(component);
    setEditForm({
      project_id: component.project_id,
      name: component.name,
      angular_file_path: component.angular_file_path,
      react_file_path: component.react_file_path,
      complexity: component.complexity,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      status: component.status,
      assignee: component.assignee,
      notes: component.notes
    });
    setShowEditModal(true);
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'project_name', header: 'Project' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className="form-select"
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as ComponentStatus)}
        >
          {COMPONENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'complexity', 
      header: 'Complexity',
      render: (value) => (
        <span className={`complexity-badge complexity-${value}`}>{value as string}</span>
      )
    },
    { 
      key: 'assignee', 
      header: 'Assignee',
      render: (value) => value || 'Unassigned'
    },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { 
      key: 'actual_hours', 
      header: 'Actual Hours',
      render: (value) => value || 'N/A'
    },
    { 
      key: 'test_coverage_percentage', 
      header: 'Test Coverage',
      render: (value) => value ? `${value}%` : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Component
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search components..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Project</label>
          <select
            className="form-select"
            value={filters.project_id || ''}
            onChange={(e) => handleProjectFilter(e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Complexity</label>
          <select
            className="form-select"
            value={filters.complexity || ''}
            onChange={(e) => handleComplexityFilter(e.target.value)}
          >
            <option value="">All Complexities</option>
            {COMPLEXITY_OPTIONS.map(complexity => (
              <option key={complexity} value={complexity}>{complexity}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          </div>
        </div>
      )}

      <DataTable 
        data={components} 
        columns={columns} 
        loading={loading}
        emptyMessage="No components found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Component</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Project *</label>
                    <select
                      className="form-select"
                      value={createForm.project_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, project_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Project</option>
                      {projects.map(project => (
                        <option key={project.id} value={project.id}>{project.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Angular File Path *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.angular_file_path}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, angular_file_path: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">React File Path</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.react_file_path || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, react_file_path: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Complexity *</label>
                      <select
                        className="form-select"
                        value={createForm.complexity}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, complexity: e.target.value as Complexity }))}
                        required
                      >
                        {COMPLEXITY_OPTIONS.map(complexity => (
                          <option key={complexity} value={complexity}>{complexity}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Estimated Hours *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={createForm.estimated_hours}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                        required
                        min="0.5"
                        max="100"
                        step="0.5"
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.assignee || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, assignee: e.target.value || undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.notes || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value || undefined }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Component
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Project *</label>
                    <select
                      className="form-select"
                      value={editForm.project_id}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, project_id: e.target.value }) : null)}
                      required
                    >
                      <option value="">Select Project</option>
                      {projects.map(project => (
                        <option key={project.id} value={project.id}>{project.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as ComponentStatus }) : null)}
                    >
                      {COMPONENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Angular File Path *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.angular_file_path}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, angular_file_path: e.target.value }) : null)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">React File Path</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.react_file_path || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, react_file_path: e.target.value || null }) : null)}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Complexity *</label>
                      <select
                        className="form-select"
                        value={editForm.complexity}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, complexity: e.target.value as Complexity }) : null)}
                        required
                      >
                        {COMPLEXITY_OPTIONS.map(complexity => (
                          <option key={complexity} value={complexity}>{complexity}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Estimated Hours *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={editForm.estimated_hours}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, estimated_hours: Number(e.target.value) }) : null)}
                        required
                        min="0.5"
                        max="100"
                        step="0.5"
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.actual_hours || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, actual_hours: e.target.value ? Number(e.target.value) : null }) : null)}
                      min="0"
                      step="0.5"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.assignee || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, assignee: e.target.value || null }) : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, notes: e.target.value || null }) : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Component
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}