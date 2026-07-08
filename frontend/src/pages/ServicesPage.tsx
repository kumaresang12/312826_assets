import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_services, create_service, update_service, delete_service } from '../api-client'
import type { Service, ServiceCreate, ServiceListParams, ServiceListResponse, ServiceType, ServiceStatus } from '../types'
import { SERVICE_TYPE_OPTIONS, SERVICE_STATUS_OPTIONS } from '../types'

function ServicesPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ServiceListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [formData, setFormData] = useState<ServiceCreate>({
    name: '',
    type: 'auth',
    java_endpoints: 0,
    description: null,
    spring_version: null,
    django_version: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadServices = async (params: ServiceListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_services(params);
      setServices(response.results);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ServiceListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const openCreateModal = () => {
    setEditingService(null);
    setFormData({
      name: '',
      type: 'auth',
      java_endpoints: 0,
      description: null,
      spring_version: null,
      django_version: null,
    });
    setShowModal(true);
  };

  const openEditModal = (service: Service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      type: service.type,
      java_endpoints: service.java_endpoints,
      description: service.description,
      spring_version: service.spring_version,
      django_version: service.django_version,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingService) {
        const updated = await update_service(editingService.id, formData);
        setServices(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Service updated successfully');
      } else {
        const created = await create_service(formData);
        setServices(prev => [...prev, created]);
        setToast('Service created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      await delete_service(id);
      setServices(prev => prev.filter(s => s.id !== id));
      setToast('Service deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getPillClass = (type: ServiceType | ServiceStatus, field: 'type' | 'status') => {
    if (field === 'type') {
      return `pill pill-${type}`;
    }
    return `pill pill-${type}`;
  };

  const columns: Column<Service>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'type',
      header: 'Type',
      render: (value) => (
        <span className={getPillClass(value as ServiceType, 'type')}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={getPillClass(value as ServiceStatus, 'status')}>
          {String(value)}
        </span>
      ),
    },
    { key: 'java_endpoints', header: 'Java Endpoints' },
    { key: 'migrated_endpoints', header: 'Migrated' },
    {
      key: 'java_endpoints',
      header: 'Progress',
      render: (_, row) => {
        const progress = row.java_endpoints > 0 ? Math.round((row.migrated_endpoints / row.java_endpoints) * 100) : 0;
        return (
          <div>
            <div className="progress-bar" style={{ width: '80px', height: '6px', marginBottom: '2px' }}>
              <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{progress}%</span>
          </div>
        );
      },
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/services/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <p className="page-description">Manage your microservices migration</p>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="form-select"
            value={filters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value)}
          >
            <option value="">All Types</option>
            {SERVICE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {SERVICE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Service
        </button>
      </div>

      <DataTable
        data={services}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No services found."
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingService ? 'Edit Service' : 'Create Service'}
              </h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-select"
                    value={formData.type}
                    onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as ServiceType }))}
                    required
                  >
                    {SERVICE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Java Endpoints *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.java_endpoints}
                    onChange={(e) => setFormData(prev => ({ ...prev, java_endpoints: Number(e.target.value) }))}
                    min="0"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Spring Version</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.spring_version || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, spring_version: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Django Version</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.django_version || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, django_version: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingService ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}

export default ServicesPage;