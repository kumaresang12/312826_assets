import { useState, useEffect } from 'react';
import { get_services, create_service, update_service, delete_service } from '../api-client';
import { SERVICE_STATUS_OPTIONS, TECHNOLOGY_OPTIONS } from '../types';
import type { ServiceResponse, ServiceRequest, ServicesListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editService, setEditService] = useState<ServiceResponse | null>(null);
  const [filters, setFilters] = useState<ServicesListParams>({});

  const [form, setForm] = useState<ServiceRequest>({
    name: '',
    description: '',
    technology: 'java',
    status: 'development',
    repository_url: '',
    test_coverage: 0
  });

  useEffect(() => {
    loadServices(filters);
  }, [filters]);

  const loadServices = async (params: ServicesListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_services(params);
      setServices(data.services);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newService = await create_service(form);
      setServices([...services, newService]);
      setShowCreateModal(false);
      resetForm();
      setToast('Service created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editService) return;
    try {
      const updated = await update_service(editService.id, form);
      setServices(services.map(s => s.id === editService.id ? updated : s));
      setEditService(null);
      resetForm();
      setToast('Service updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      await delete_service(id);
      setServices(services.filter(s => s.id !== id));
      setToast('Service deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      technology: 'java',
      status: 'development',
      repository_url: '',
      test_coverage: 0
    });
  };

  const openEditModal = (service: ServiceResponse) => {
    setEditService(service);
    setForm({
      name: service.name,
      description: service.description || '',
      technology: service.technology,
      status: service.status,
      repository_url: service.repository_url || '',
      test_coverage: service.test_coverage || 0
    });
  };

  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'technology', header: 'Technology' },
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
      key: 'test_coverage',
      header: 'Test Coverage',
      render: (value) => value ? `${Number(value).toFixed(1)}%` : 'N/A'
    },
    { key: 'repository_url', header: 'Repository' },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading services...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Service
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search services..."
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {SERVICE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Technology</label>
          <select
            className="form-select"
            value={filters.technology || ''}
            onChange={(e) => setFilters({ ...filters, technology: e.target.value as any })}
          >
            <option value="">All</option>
            {TECHNOLOGY_OPTIONS.map(tech => (
              <option key={tech} value={tech}>{tech}</option>
            ))}
          </select>
        </div>
        
        <button className="btn btn-secondary" onClick={() => loadServices(filters)}>
          Refresh
        </button>
      </div>

      <div className="card">
        <DataTable data={services} columns={columns} />
      </div>

      {(showCreateModal || editService) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editService ? 'Edit Service' : 'Create Service'}
              </h2>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowCreateModal(false);
                  setEditService(null);
                  resetForm();
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={editService ? handleEdit : handleCreate} className="form">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Technology *</label>
                <select
                  className="form-select"
                  value={form.technology}
                  onChange={(e) => setForm({ ...form, technology: e.target.value as any })}
                  required
                >
                  {TECHNOLOGY_OPTIONS.map(tech => (
                    <option key={tech} value={tech}>{tech}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  required
                >
                  {SERVICE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={form.repository_url}
                  onChange={(e) => setForm({ ...form, repository_url: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="100"
                  step="0.1"
                  value={form.test_coverage}
                  onChange={(e) => setForm({ ...form, test_coverage: Number(e.target.value) })}
                />
              </div>
              
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCreateModal(false);
                  setEditService(null);
                  resetForm();
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editService ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}