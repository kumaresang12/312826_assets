import React, { useState, useEffect } from 'react';
import { get_components, get_waves, create_component, update_component, delete_component } from '../api-client';
import { FRAMEWORK_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import type { Component, ComponentCreateRequest, ComponentUpdateRequest, ComponentListParams, Wave } from '../types';
import DataTable from '../components/DataTable';

export default function ComponentsPage() {
  const [components, setComponents] = useState<Component[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<Component | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreateRequest>({
    name: '',
    current_framework: 'angular',
    target_framework: 'react',
    status: 'not_started',
    wave_id: '',
    file_path: '',
    complexity: 'low',
    estimated_hours: null,
  });
  const [editForm, setEditForm] = useState<ComponentUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const loadComponents = async (params: ComponentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_components(params);
      setComponents(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadWaves = async () => {
    try {
      const response = await get_waves();
      setWaves(response.items);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadComponents(filters);
  }, [filters]);

  useEffect(() => {
    loadWaves();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newComponent = await create_component(createForm);
      setComponents([...components, newComponent]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        current_framework: 'angular',
        target_framework: 'react',
        status: 'not_started',
        wave_id: '',
        file_path: '',
        complexity: 'low',
        estimated_hours: null,
      });
      setToast('Component created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComponent) return;
    try {
      const updatedComponent = await update_component(editingComponent.id, editForm);
      setComponents(components.map(c => c.id === updatedComponent.id ? updatedComponent : c));
      setEditingComponent(null);
      setEditForm({});
      setToast('Component updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter(c => c.id !== id));
      setToast('Component deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleStatusUpdate = async (component: Component, newStatus: string) => {
    setUpdating(component.id);
    try {
      const updatedComponent = await update_component(component.id, { status: newStatus as any });
      setComponents(components.map(c => c.id === updatedComponent.id ? updatedComponent : c));
      setToast('Status updated');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const columns = [
    {
      key: 'name' as keyof Component,
      header: 'Name',
    },
    {
      key: 'current_framework' as keyof Component,
      header: 'Current Framework',
      render: (value: any) => (
        <span className={`status-pill framework-${value}`}>{value}</span>
      ),
    },
    {
      key: 'target_framework' as keyof Component,
      header: 'Target Framework',
      render: (value: any) => (
        <span className={`status-pill framework-${value}`}>{value}</span>
      ),
    },
    {
      key: 'status' as keyof Component,
      header: 'Status',
      render: (value: any, row: Component) => (
        <select
          value={value}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
          className="select"
          disabled={updating === row.id}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {COMPONENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'complexity' as keyof Component,
      header: 'Complexity',
      render: (value: any) => (
        <span className={`status-pill complexity-${value}`}>{value}</span>
      ),
    },
    {
      key: 'estimated_hours' as keyof Component,
      header: 'Est. Hours',
      render: (value: any) => value || '-',
    },
    {
      key: 'actual_hours' as keyof Component,
      header: 'Actual Hours',
      render: (value: any) => value || '-',
    },
    {
      key: 'test_coverage' as keyof Component,
      header: 'Test Coverage',
      render: (value: any) => value ? `${value}%` : '-',
    },
    {
      key: 'id' as keyof Component,
      header: 'Actions',
      render: (value: any, row: Component) => (
        <div className="actions">
          <button
            onClick={() => {
              setEditingComponent(row);
              setEditForm({
                name: row.name,
                status: row.status,
                wave_id: row.wave_id,
                file_path: row.file_path,
                complexity: row.complexity,
                estimated_hours: row.estimated_hours,
                actual_hours: row.actual_hours,
                test_coverage: row.test_coverage,
              });
            }}
            className="btn-icon"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn-icon btn-danger"
            title="Delete"
          >
            🗑️
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h2>Components</h2>
        <button onClick={() => setShowCreateModal(true)} className="btn">
          + Add Component
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select
            className="select"
            value={filters.wave_id || ''}
            onChange={(e) => setFilters({ ...filters, wave_id: e.target.value || undefined })}
          >
            <option value="">All waves</option>
            {waves.map(wave => (
              <option key={wave.id} value={wave.id}>{wave.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select
            className="select"
            value={filters.framework || ''}
            onChange={(e) => setFilters({ ...filters, framework: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {FRAMEWORK_OPTIONS.map(framework => (
              <option key={framework} value={framework}>{framework}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or path"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>

        <button onClick={() => loadComponents(filters)} className="btn-icon" title="Refresh">
          🔄
        </button>
      </div>

      <DataTable
        data={components}
        columns={columns}
        loading={loading}
        emptyMessage="No components found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Component</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn-icon">✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Current Framework</label>
                  <select
                    className="select"
                    value={createForm.current_framework}
                    onChange={(e) => setCreateForm({ ...createForm, current_framework: e.target.value as any })}
                    required
                  >
                    {FRAMEWORK_OPTIONS.map(framework => (
                      <option key={framework} value={framework}>{framework}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Target Framework</label>
                  <select
                    className="select"
                    value={createForm.target_framework}
                    onChange={(e) => setCreateForm({ ...createForm, target_framework: e.target.value as any })}
                    required
                  >
                    {FRAMEWORK_OPTIONS.map(framework => (
                      <option key={framework} value={framework}>{framework}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                    required
                  >
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select
                    className="select"
                    value={createForm.wave_id}
                    onChange={(e) => setCreateForm({ ...createForm, wave_id: e.target.value })}
                    required
                  >
                    <option value="">Select wave</option>
                    {waves.map(wave => (
                      <option key={wave.id} value={wave.id}>{wave.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">File Path</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.file_path || ''}
                    onChange={(e) => setCreateForm({ ...createForm, file_path: e.target.value })}
                    maxLength={500}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select
                    className="select"
                    value={createForm.complexity}
                    onChange={(e) => setCreateForm({ ...createForm, complexity: e.target.value as any })}
                  >
                    {COMPLEXITY_OPTIONS.map(complexity => (
                      <option key={complexity} value={complexity}>{complexity}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    value={createForm.estimated_hours || ''}
                    onChange={(e) => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Add Component
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingComponent && (
        <div className="modal-overlay" onClick={() => setEditingComponent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button onClick={() => setEditingComponent(null)} className="btn-icon">✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Keep current</option>
                    {COMPONENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select
                    className="select"
                    value={editForm.wave_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, wave_id: e.target.value })}
                  >
                    <option value="">Keep current</option>
                    {waves.map(wave => (
                      <option key={wave.id} value={wave.id}>{wave.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">File Path</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.file_path || ''}
                    onChange={(e) => setEditForm({ ...editForm, file_path: e.target.value })}
                    maxLength={500}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select
                    className="select"
                    value={editForm.complexity || ''}
                    onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as any })}
                  >
                    <option value="">Keep current</option>
                    {COMPLEXITY_OPTIONS.map(complexity => (
                      <option key={complexity} value={complexity}>{complexity}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    value={editForm.estimated_hours || ''}
                    onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    value={editForm.actual_hours || ''}
                    onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    max="100"
                    value={editForm.test_coverage || ''}
                    onChange={(e) => setEditForm({ ...editForm, test_coverage: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setEditingComponent(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Update Component
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}