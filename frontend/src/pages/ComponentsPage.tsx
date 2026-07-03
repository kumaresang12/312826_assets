import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_components, create_component, update_component, delete_component, get_phases, get_team_members } from '../api-client';
import type { ComponentResponse, ComponentRequest, ComponentListParams, ComponentStatus, Priority, PhaseResponse, TeamMemberResponse } from '../types';
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [formData, setFormData] = useState<ComponentRequest>({
    name: '',
    type: 'component',
    phase_id: '',
    priority: 'medium',
    status: 'pending'
  });
  const [filters, setFilters] = useState<ComponentListParams>({
    phase_id: searchParams.get('phase_id') || undefined,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    search: searchParams.get('search') || undefined
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    loadPhases();
    loadTeamMembers();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, String(value));
    });
    setSearchParams(params);
  }, [filters, setSearchParams]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_components(filters);
      setComponents(data.data);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPhases = async () => {
    try {
      const data = await get_phases();
      setPhases(data);
    } catch (err) {
      console.error('Failed to load phases:', err);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const data = await get_team_members();
      setTeamMembers(data);
    } catch (err) {
      console.error('Failed to load team members:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingComponent) {
        const updated = await update_component(editingComponent.id, formData);
        setComponents(components.map(c => c.id === updated.id ? updated : c));
        setToast('Component updated successfully');
      } else {
        const created = await create_component(formData);
        setComponents([created, ...components]);
        setToast('Component created successfully');
      }
      closeModal();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter(c => c.id !== id));
      setToast('Component deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (component: ComponentResponse, newStatus: ComponentStatus) => {
    try {
      const updated = await update_component(component.id, { ...component, status: newStatus });
      setComponents(components.map(c => c.id === updated.id ? updated : c));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handlePriorityChange = async (component: ComponentResponse, newPriority: Priority) => {
    try {
      const updated = await update_component(component.id, { ...component, priority: newPriority });
      setComponents(components.map(c => c.id === updated.id ? updated : c));
      setToast('Priority updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingComponent(null);
    setFormData({
      name: '',
      type: 'component',
      phase_id: '',
      priority: 'medium',
      status: 'pending'
    });
    setShowModal(true);
  };

  const openEditModal = (component: ComponentResponse) => {
    setEditingComponent(component);
    setFormData({
      name: component.name,
      type: component.type,
      description: component.description,
      phase_id: component.phase_id,
      assigned_to: component.assigned_to,
      priority: component.priority,
      status: component.status,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      completion_percentage: component.completion_percentage,
      notes: component.notes
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingComponent(null);
  };

  const clearFilters = () => {
    setFilters({});
  };

  const getStatusBadgeClass = (status: ComponentStatus) => {
    switch (status) {
      case 'pending': return 'badge-gray';
      case 'in_progress': return 'badge-blue';
      case 'testing': return 'badge-yellow';
      case 'completed': return 'badge-green';
      case 'blocked': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const getPriorityBadgeClass = (priority: Priority) => {
    switch (priority) {
      case 'low': return 'badge-gray';
      case 'medium': return 'badge-yellow';
      case 'high': return 'badge-orange';
      case 'critical': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type' },
    {
      key: 'phase_name',
      header: 'Phase',
      render: (value) => value || 'N/A'
    },
    {
      key: 'assignee_name',
      header: 'Assignee',
      render: (value) => value || 'Unassigned'
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, component) => (
        <select
          value={component.priority}
          onChange={(e) => handlePriorityChange(component, e.target.value as Priority)}
          className={`badge ${getPriorityBadgeClass(component.priority)}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, component) => (
        <select
          value={component.status}
          onChange={(e) => handleStatusChange(component, e.target.value as ComponentStatus)}
          className={`badge ${getStatusBadgeClass(component.status)}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {COMPONENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status.replace('_', ' ')}
            </option>
          ))}
        </select>
      )
    },
    {
      key: 'completion_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="flex items-center gap-2">
          <div className="progress-bar" style={{ width: '60px' }}>
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span className="text-sm">{value}%</span>
        </div>
      )
    },
    { key: 'estimated_hours', header: 'Est. Hours', render: (value) => value || 'N/A' },
    { key: 'actual_hours', header: 'Actual Hours', render: (value) => value || 'N/A' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, component) => (
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/components/${component.id}`)}
            className="btn btn-sm btn-secondary"
          >
            View Details
          </button>
          <button
            onClick={() => openEditModal(component)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(component.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Component
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
            placeholder="Search components..."
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label className="form-label">Phase</label>
          <select
            value={filters.phase_id || ''}
            onChange={(e) => setFilters({ ...filters, phase_id: e.target.value || undefined })}
            className="form-select"
          >
            <option value="">All Phases</option>
            {phases.map(phase => (
              <option key={phase.id} value={phase.id}>
                {phase.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as ComponentStatus || undefined })}
            className="form-select"
          >
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Priority</label>
          <select
            value={filters.priority || ''}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value as Priority || undefined })}
            className="form-select"
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>
        <button onClick={clearFilters} className="btn btn-secondary">
          Clear Filters
        </button>
      </div>

      <DataTable
        data={components}
        columns={columns}
        loading={loading}
        emptyMessage="No components found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingComponent ? 'Edit Component' : 'Create Component'}
              </h2>
              <button onClick={closeModal} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="form-select"
                    required
                  >
                    {COMPONENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="form-textarea"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase *</label>
                  <select
                    value={formData.phase_id}
                    onChange={(e) => setFormData({ ...formData, phase_id: e.target.value })}
                    className="form-select"
                    required
                  >
                    <option value="">Select Phase</option>
                    {phases.map(phase => (
                      <option key={phase.id} value={phase.id}>
                        {phase.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select
                    value={formData.assigned_to || ''}
                    onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value || undefined })}
                    className="form-select"
                  >
                    <option value="">Unassigned</option>
                    {teamMembers.map(member => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                    className="form-select"
                    required
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    value={formData.status || 'pending'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as ComponentStatus })}
                    className="form-select"
                  >
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.estimated_hours || ''}
                    onChange={(e) => setFormData({ ...formData, estimated_hours: Number(e.target.value) || undefined })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.actual_hours || ''}
                    onChange={(e) => setFormData({ ...formData, actual_hours: Number(e.target.value) || undefined })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Completion Percentage</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.completion_percentage || ''}
                    onChange={(e) => setFormData({ ...formData, completion_percentage: Number(e.target.value) || undefined })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="form-textarea"
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={closeModal} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingComponent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ComponentsPage;