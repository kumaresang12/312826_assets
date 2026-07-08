import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { get_services, create_service, update_service, delete_service } from '../api-client';
import type { ServiceResponse, ServiceRequest, ServiceListParams } from '../types';
import { SERVICE_STATUS_OPTIONS, SERVICE_COMPLEXITY_OPTIONS } from '../types';

function ServicesPage() {
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ServiceListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null);
  const [createForm, setCreateForm] = useState<ServiceRequest>({
    name: '',
    description: '',
    complexity: 'medium',
    java_framework: '',
    target_framework: 'Django REST Framework',
    repository_url: '',
    dependencies: [],
    migration_notes: ''
  });
  const [editForm, setEditForm] = useState<ServiceRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const initialFilters: ServiceListParams = {};
    const status = searchParams.get('status');
    const complexity = searchParams.get('complexity');
    const search = searchParams.get('search');
    
    if (status && SERVICE_STATUS_OPTIONS.includes(status as any)) {
      initialFilters.status = status as any;
    }
    if (complexity && SERVICE_COMPLEXITY_OPTIONS.includes(complexity as any)) {
      initialFilters.complexity = complexity as any;
    }
    if (search) {
      initialFilters.search = search;
    }
    
    setFilters(initialFilters);
  }, [searchParams]);

  useEffect(() => {
    loadServices();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadServices = async () => {
    try {
      const response = await get_services(filters);
      setServices(response.results);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newService = await create_service(createForm);
      setServices(prev => [newService, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        complexity: 'medium',
        java_framework: '',
        target_framework: 'Django REST Framework',
        repository_url: '',
        dependencies: [],
        migration_notes: ''
      });
      setToast('Service created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService || !editForm) return;
    
    try {
      const updatedService = await update_service(editingService.id, editForm);
      setServices(prev => prev.map(s => s.id === updatedService.id ? updatedService : s));
      setShowEditModal(false);
      setEditingService(null);
      setEditForm(null);
      setToast('Service updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    
    try {
      await delete_service(id);
      setServices(prev => prev.filter(s => s.id !== id));
      setToast('Service deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (service: ServiceResponse) => {
    setEditingService(service);
    setEditForm({
      name: service.name,
      description: service.description || '',
      complexity: service.complexity,
      java_framework: service.java_framework,
      target_framework: service.target_framework,
      repository_url: service.repository_url || '',
      dependencies: service.dependencies,
      migration_notes: service.migration_notes || ''
    });
    setShowEditModal(true);
  };

  const getProgressClass = (progress: number) => {
    if (progress <= 33) return 'progress-0-33';
    if (progress <= 66) return 'progress-34-66';
    return 'progress-67-100';
  };

  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="progress-bar">
          <div 
            className={`progress-fill ${getProgressClass(Number(value))}`}
            style={{ width: `${value}%` }}
          />
        </div>
      )
    },
    { key: 'java_framework', header: 'Java Framework' },
    { key: 'target_framework', header: 'Target Framework' },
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
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/services/${row.id}`)}
          >
            Details
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <p className="page-description">Manage Java to Django service migrations</p>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              status: e.target.value as any || undefined 
            }))}
          >
            <option value="">All</option>
            {SERVICE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select 
            className="select"
            value={filters.complexity || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              complexity: e.target.value as any || undefined 
            }))}
          >
            <option value="">All</option>
            {SERVICE_COMPLEXITY_OPTIONS.map(complexity => (
              <option key={complexity} value={complexity}>{complexity}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text"
            className="input"
            placeholder="Search services..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>

        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Service
        </button>

        <button className="btn btn-secondary" onClick={() => loadServices()}>
          Refresh
        </button>
      </div>

      <DataTable data={services} columns={columns} />

      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Service</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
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
              <div className="form-group">
                <label className="form-label">Complexity *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.complexity}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, complexity: e.target.value as any }))}
                >
                  {SERVICE_COMPLEXITY_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Java Framework *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.java_framework}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, java_framework: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Framework *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.target_framework}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, target_framework: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={createForm.repository_url}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, repository_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Migration Notes</label>
                <textarea
                  className="form-textarea"
                  value={createForm.migration_notes}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, migration_notes: e.target.value }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Service</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity *</label>
                <select
                  className="form-select"
                  required
                  value={editForm.complexity}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, complexity: e.target.value as any } : null)}
                >
                  {SERVICE_COMPLEXITY_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Java Framework *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.java_framework}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, java_framework: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Framework *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.target_framework}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, target_framework: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={editForm.repository_url}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, repository_url: e.target.value } : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Migration Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.migration_notes}
                  onChange={(e) => setEditForm(prev => prev ? { ...prev, migration_notes: e.target.value } : null)}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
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

export default ServicesPage;