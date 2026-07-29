import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_systems, create_system, update_system, delete_system } from '../api-client'
import type { SystemResponse, SystemListParams, CreateSystem } from '../types'
import { SYSTEM_TYPE_OPTIONS, ENVIRONMENT_OPTIONS, SYSTEM_STATUS_OPTIONS } from '../types'

export default function SystemsPage() {
  const navigate = useNavigate();
  const [systems, setSystems] = useState<SystemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SystemListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState<SystemResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateSystem>({
    name: '',
    system_type: 'S4HANA',
    environment: 'development',
    endpoint: '',
    description: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (filterParams: SystemListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_systems(filterParams);
      setSystems(data.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof SystemListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleStatusCheckboxChange = (status: string, checked: boolean) => {
    const currentStatuses = filters.status || [];
    if (checked) {
      setFilters(prev => ({ ...prev, status: [...currentStatuses, status] }));
    } else {
      setFilters(prev => ({ ...prev, status: currentStatuses.filter(s => s !== status) }));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newSystem = await create_system(createForm);
      setSystems(prev => [newSystem, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', system_type: 'S4HANA', environment: 'development', endpoint: '', description: '' });
      setToast('System registered successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSystem) return;
    try {
      const updated = await update_system(selectedSystem.id, createForm);
      setSystems(prev => prev.map(item => item.id === updated.id ? updated : item));
      setShowEditModal(false);
      setSelectedSystem(null);
      setToast('System updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this system?')) return;
    try {
      await delete_system(id);
      setSystems(prev => prev.filter(item => item.id !== id));
      setToast('System deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (system: SystemResponse) => {
    setSelectedSystem(system);
    setCreateForm({
      name: system.name,
      system_type: system.system_type,
      environment: system.environment,
      endpoint: system.endpoint,
      description: system.description || ''
    });
    setShowEditModal(true);
  };

  const getStatusClass = (status: string) => `badge badge-${status}`;
  const getSystemTypeClass = (type: string) => {
    const colors: Record<string, string> = {
      'S4HANA': 'badge-open',
      'BTP': 'badge-investigating', 
      'SAC': 'badge-healthy',
      'SuccessFactors': 'badge-warning',
      'Ariba': 'badge-pending',
      'Concur': 'badge-critical'
    };
    return `badge ${colors[type] || 'badge-pending'}`;
  };

  const columns = [
    { key: 'name' as keyof SystemResponse, header: 'Name' },
    { 
      key: 'system_type' as keyof SystemResponse, 
      header: 'Type',
      render: (value: SystemResponse[keyof SystemResponse], row: SystemResponse) => <span className={getSystemTypeClass(value as string)}>{value as string}</span>
    },
    { key: 'environment' as keyof SystemResponse, header: 'Environment' },
    { 
      key: 'status' as keyof SystemResponse, 
      header: 'Status',
      render: (value: SystemResponse[keyof SystemResponse], row: SystemResponse) => <span className={getStatusClass(value as string)}>{value as string}</span>
    },
    { 
      key: 'last_check' as keyof SystemResponse, 
      header: 'Last Check',
      render: (value: SystemResponse[keyof SystemResponse], row: SystemResponse) => (value as string | null) ? new Date(value as string).toLocaleString() : 'Never'
    },
    {
      key: 'id' as keyof SystemResponse,
      header: 'Actions',
      render: (value: SystemResponse[keyof SystemResponse], row: SystemResponse) => (
        <div className="table-actions">
          <button onClick={() => navigate(`/systems/${row.id}`)} className="btn btn-sm btn-secondary">
            Details
          </button>
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-sm btn-danger">
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Systems</h1>
        <p className="page-subtitle">SAP systems inventory and monitoring</p>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Register System
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search systems..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Environment</label>
            <select
              className="form-select"
              value={filters.environment || ''}
              onChange={(e) => handleFilterChange('environment', e.target.value)}
            >
              <option value="">All</option>
              {ENVIRONMENT_OPTIONS.map(env => (
                <option key={env} value={env}>{env}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="checkbox-group">
              {SYSTEM_STATUS_OPTIONS.map(status => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={(filters.status || []).includes(status)}
                    onChange={(e) => handleStatusCheckboxChange(status, e.target.checked)}
                  />
                  <label>{status}</label>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={systems}
        columns={columns}
        loading={loading}
        emptyMessage="No systems found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Register System</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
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
                <label className="form-label">System Type *</label>
                <select
                  className="form-select"
                  value={createForm.system_type}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, system_type: e.target.value as any }))}
                  required
                >
                  {SYSTEM_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Environment *</label>
                <select
                  className="form-select"
                  value={createForm.environment}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, environment: e.target.value as any }))}
                  required
                >
                  {ENVIRONMENT_OPTIONS.map(env => (
                    <option key={env} value={env}>{env}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Endpoint *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.endpoint}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, endpoint: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Register System
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit System</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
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
                <label className="form-label">System Type *</label>
                <select
                  className="form-select"
                  value={createForm.system_type}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, system_type: e.target.value as any }))}
                  required
                >
                  {SYSTEM_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Environment *</label>
                <select
                  className="form-select"
                  value={createForm.environment}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, environment: e.target.value as any }))}
                  required
                >
                  {ENVIRONMENT_OPTIONS.map(env => (
                    <option key={env} value={env}>{env}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Endpoint *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.endpoint}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, endpoint: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update System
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