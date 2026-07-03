import { useState, useEffect } from 'react'
import { get_components, get_projects, create_component, update_component, delete_component } from '../api-client'
import { COMPONENT_STATUS_OPTIONS, COMPONENT_COMPLEXITY_OPTIONS } from '../types'
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, Project } from '../types'
import DataTable, { Column } from '../components/DataTable'

function ComponentsPage() {
  const [components, setComponents] = useState<Component[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<Component | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreate>({
    project_id: '',
    name: '',
    path: '',
    status: 'not_started',
    complexity: 'low',
    estimated_hours: 1,
    assignee: null,
    notes: null,
    dependencies: []
  });
  const [updateForm, setUpdateForm] = useState<ComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    advanced: false
  });
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedComplexities, setSelectedComplexities] = useState<string[]>([]);

  const loadComponents = async (params: ComponentListParams = {}) => {
    try {
      setError(null);
      const response = await get_components(params);
      setComponents(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await get_projects();
      setProjects(response.items);
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newComponent = await create_component(createForm);
      setComponents(prev => [newComponent, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        project_id: '',
        name: '',
        path: '',
        status: 'not_started',
        complexity: 'low',
        estimated_hours: 1,
        assignee: null,
        notes: null,
        dependencies: []
      });
      setToast('Component created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComponent) return;
    setSubmitting(true);
    try {
      const updatedComponent = await update_component(editingComponent.id, updateForm);
      setComponents(prev => prev.map(c => c.id === editingComponent.id ? updatedComponent : c));
      setEditingComponent(null);
      setUpdateForm({});
      setToast('Component updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    setDeleting(id);
    try {
      await delete_component(id);
      setComponents(prev => prev.filter(c => c.id !== id));
      setToast('Component deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleStatusUpdate = async (component: Component, newStatus: string) => {
    try {
      const updated = await update_component(component.id, { status: newStatus as any });
      setComponents(prev => prev.map(c => c.id === component.id ? updated : c));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    const filterParams = {
      ...filters,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
      complexity: selectedComplexities.length > 0 ? selectedComplexities : undefined
    };
    loadComponents(filterParams);
  };

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const newStatuses = checked
      ? [...selectedStatuses, status]
      : selectedStatuses.filter(s => s !== status);
    setSelectedStatuses(newStatuses);
    setFilters(prev => ({ ...prev, status: newStatuses.length > 0 ? newStatuses : undefined }));
  };

  const handleComplexityFilterChange = (complexity: string, checked: boolean) => {
    const newComplexities = checked
      ? [...selectedComplexities, complexity]
      : selectedComplexities.filter(c => c !== complexity);
    setSelectedComplexities(newComplexities);
    setFilters(prev => ({ ...prev, complexity: newComplexities.length > 0 ? newComplexities : undefined }));
  };

  useEffect(() => {
    const filterParams = {
      ...filters,
      status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
      complexity: selectedComplexities.length > 0 ? selectedComplexities : undefined
    };
    loadComponents(filterParams);
  }, [filters, selectedStatuses, selectedComplexities]);

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getProjectName = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    return project?.name || 'Unknown';
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'project_id', 
      header: 'Project',
      render: (value) => getProjectName(value as string)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
          className="select"
          style={{ fontSize: '0.75rem', padding: '0.25rem' }}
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
        <span className={`badge badge-${value}`}>{value}</span>
      )
    },
    { key: 'assignee', header: 'Assignee', render: (value) => value || 'Unassigned' },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'actual_hours', header: 'Actual Hours', render: (value) => value || '-' },
    { 
      key: 'test_coverage', 
      header: 'Test Coverage',
      render: (value) => value ? `${Number(value).toFixed(0)}%` : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            onClick={() => {
              setEditingComponent(row);
              setUpdateForm({
                name: row.name,
                status: row.status,
                complexity: row.complexity,
                estimated_hours: row.estimated_hours,
                actual_hours: row.actual_hours,
                assignee: row.assignee,
                notes: row.notes,
                dependencies: row.dependencies,
                test_coverage: row.test_coverage
              });
            }}
            className="icon-btn"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
            className="icon-btn"
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div 
          className="collapsible-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <span>Filters</span>
          <span className={`chevron ${openSections.filters ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.filters && (
          <div className="collapsible-content">
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Project</label>
                <select
                  className="select"
                  value={filters.project_id || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, project_id: e.target.value || undefined }))}
                >
                  <option value="">All Projects</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              <div className="filter-group">
                <label className="filter-label">Assignee</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Filter by assignee..."
                  value={filters.assignee || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, assignee: e.target.value || undefined }))}
                />
              </div>
              <div className="filter-group">
                <label className="filter-label">Search</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Search components..."
                  value={filters.search || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'end', gap: '0.5rem' }}>
                <button onClick={handleRefresh} className="icon-btn refresh-btn" title="Refresh">
                  ↻
                </button>
                <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
                  + Add Component
                </button>
              </div>
            </div>
          </div>
        )}

        <div 
          className="collapsible-header"
          onClick={() => setOpenSections(prev => ({ ...prev, advanced: !prev.advanced }))}
        >
          <span>Advanced Filters</span>
          <span className={`chevron ${openSections.advanced ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.advanced && (
          <div className="collapsible-content">
            <div style={{ display: 'flex', gap: '2rem' }}>
              <div className="filter-group">
                <label className="filter-label">Status</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {COMPONENT_STATUS_OPTIONS.map(status => (
                    <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedStatuses.includes(status)}
                        onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                      />
                      <span style={{ fontSize: '0.875rem' }}>{status}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-group">
                <label className="filter-label">Complexity</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {COMPONENT_COMPLEXITY_OPTIONS.map(complexity => (
                    <label key={complexity} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedComplexities.includes(complexity)}
                        onChange={(e) => handleComplexityFilterChange(complexity, e.target.checked)}
                      />
                      <span style={{ fontSize: '0.875rem' }}>{complexity}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-body">
            <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <div className="card">
        <DataTable data={components} columns={columns} loading={loading} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Component</h3>
              <button onClick={() => setShowCreateModal(false)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Project</label>
                  <select
                    className="form-input select"
                    value={createForm.project_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, project_id: e.target.value }))}
                    required
                  >
                    <option value="">Select a project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.path}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, path: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="form-input select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Complexity</label>
                  <select
                    className="form-input select"
                    value={createForm.complexity}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, complexity: e.target.value as any }))}
                    required
                  >
                    {COMPONENT_COMPLEXITY_OPTIONS.map(complexity => (
                      <option key={complexity} value={complexity}>{complexity}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.estimated_hours}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                    required
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.assignee || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, assignee: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input textarea"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingComponent && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button onClick={() => setEditingComponent(null)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.name || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input select"
                    value={updateForm.status || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    <option value="">No change</option>
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select
                    className="form-input select"
                    value={updateForm.complexity || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, complexity: e.target.value as any }))}
                  >
                    <option value="">No change</option>
                    {COMPONENT_COMPLEXITY_OPTIONS.map(complexity => (
                      <option key={complexity} value={complexity}>{complexity}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={updateForm.estimated_hours || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={updateForm.actual_hours || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, actual_hours: Number(e.target.value) }))}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.assignee || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, assignee: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input textarea"
                    value={updateForm.notes || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, notes: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={updateForm.test_coverage || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, test_coverage: Number(e.target.value) }))}
                    min="0"
                    max="100"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setEditingComponent(null)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ComponentsPage;