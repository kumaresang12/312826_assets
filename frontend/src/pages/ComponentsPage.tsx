import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { type Column } from '../components/DataTable'
import { get_components, create_component, update_component, delete_component } from '../api-client'
import type { Component, ComponentRequest, ComponentListParams } from '../types'
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPONENT_PRIORITY_OPTIONS } from '../types'

export default function ComponentsPage() {
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<Component | null>(null);
  const [createForm, setCreateForm] = useState<ComponentRequest>({
    name: '',
    description: null,
    type: 'api',
    wave: 1,
    status: 'pending',
    priority: 'medium',
    php_file_path: null,
    jakarta_class_name: null,
    estimated_hours: 0,
    actual_hours: null,
    assignee: null,
    notes: null,
  });
  const [editForm, setEditForm] = useState<ComponentRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const params: ComponentListParams = {};
    if (searchParams.get('wave')) params.wave = Number(searchParams.get('wave'));
    if (searchParams.get('status')) params.status = searchParams.get('status') as any;
    if (searchParams.get('type')) params.type = searchParams.get('type') as any;
    if (searchParams.get('priority')) params.priority = searchParams.get('priority') as any;
    setFilters(params);
  }, [searchParams]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const response = await get_components(filters);
        setComponents(response.data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ComponentListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newComponent = await create_component(createForm);
      setComponents(prev => [newComponent, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: null,
        type: 'api',
        wave: 1,
        status: 'pending',
        priority: 'medium',
        php_file_path: null,
        jakarta_class_name: null,
        estimated_hours: 0,
        actual_hours: null,
        assignee: null,
        notes: null,
      });
      setToast('Component created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComponent || !editForm) return;
    try {
      const updatedComponent = await update_component(editingComponent.id, editForm);
      setComponents(prev => prev.map(c => c.id === updatedComponent.id ? updatedComponent : c));
      setShowEditModal(false);
      setEditingComponent(null);
      setEditForm(null);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (component: Component) => {
    if (!window.confirm(`Delete component "${component.name}"?`)) return;
    try {
      await delete_component(component.id);
      setComponents(prev => prev.filter(c => c.id !== component.id));
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (component: Component) => {
    setEditingComponent(component);
    setEditForm({
      name: component.name,
      description: component.description,
      type: component.type,
      wave: component.wave,
      status: component.status,
      priority: component.priority,
      php_file_path: component.php_file_path,
      jakarta_class_name: component.jakarta_class_name,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      assignee: component.assignee,
      notes: component.notes,
    });
    setShowEditModal(true);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-gray';
      case 'in_progress': return 'badge-blue';
      case 'completed': return 'badge-green';
      case 'blocked': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'critical': return 'badge-red';
      case 'high': return 'badge-orange';
      case 'medium': return 'badge-yellow';
      case 'low': return 'badge-green';
      default: return 'badge-gray';
    }
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'type',
      header: 'Type',
      render: (value) => <span className="badge badge-gray">{value}</span>
    },
    {
      key: 'wave',
      header: 'Wave',
      render: (value) => <span className="badge badge-blue">Wave {value}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{value}</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`badge ${getPriorityBadgeClass(String(value))}`}>{value}</span>
    },
    { key: 'assignee', header: 'Assignee', render: (value) => value || '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: (value) => `${value}h` },
    { key: 'actual_hours', header: 'Actual Hours', render: (value) => value ? `${value}h` : '-' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/components/${row.id}`)}>
            Details
          </button>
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
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Component
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave || ''} onChange={(e) => handleFilterChange('wave', e.target.value ? Number(e.target.value) : undefined)}>
            <option value="">All Waves</option>
            {[1,2,3,4,5,6,7].map(w => <option key={w} value={w}>Wave {w}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value || undefined)}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.type || ''} onChange={(e) => handleFilterChange('type', e.target.value || undefined)}>
            <option value="">All Types</option>
            {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value || undefined)}>
            <option value="">All Priorities</option>
            {COMPONENT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          {loading ? (
            <div className="loading">Loading components...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : (
            <DataTable data={components} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Component</h3>
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name <span className="form-required">*</span></label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={createForm.type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, type: e.target.value as any }))}
                    >
                      {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Wave <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={createForm.wave}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, wave: Number(e.target.value) }))}
                    >
                      {[1,2,3,4,5,6,7].map(w => <option key={w} value={w}>Wave {w}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={createForm.status}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={createForm.priority}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                    >
                      {COMPONENT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours <span className="form-required">*</span></label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="0"
                      step="0.1"
                      value={createForm.estimated_hours}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, estimated_hours: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      step="0.1"
                      value={createForm.actual_hours || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, actual_hours: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.assignee || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, assignee: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PHP File Path</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.php_file_path || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, php_file_path: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Jakarta Class Name</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.jakarta_class_name || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, jakarta_class_name: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="textarea"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={createForm.notes || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value || null }))}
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
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name <span className="form-required">*</span></label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, type: e.target.value as any } : null)}
                    >
                      {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Wave <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.wave}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, wave: Number(e.target.value) } : null)}
                    >
                      {[1,2,3,4,5,6,7].map(w => <option key={w} value={w}>Wave {w}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                    >
                      {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.priority}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, priority: e.target.value as any } : null)}
                    >
                      {COMPONENT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours <span className="form-required">*</span></label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="0"
                      step="0.1"
                      value={editForm.estimated_hours}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, estimated_hours: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      step="0.1"
                      value={editForm.actual_hours || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, actual_hours: e.target.value ? Number(e.target.value) : null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.assignee || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, assignee: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PHP File Path</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.php_file_path || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, php_file_path: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Jakarta Class Name</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.jakarta_class_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, jakarta_class_name: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="textarea"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, notes: e.target.value || null } : null)}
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
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}