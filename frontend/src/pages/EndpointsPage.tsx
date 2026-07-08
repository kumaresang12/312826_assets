import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_endpoints, get_services, create_endpoint, update_endpoint, delete_endpoint } from '../api-client'
import type { Endpoint, EndpointCreate, EndpointListParams, Service, HttpMethod, MigrationStatus } from '../types'
import { HTTP_METHOD_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types'

function EndpointsPage() {
  const navigate = useNavigate();
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EndpointListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState<Endpoint | null>(null);
  const [formData, setFormData] = useState<EndpointCreate>({
    service_id: '',
    method: 'GET',
    path: '',
    java_implementation: null,
    auth_required: false,
    scope_required: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadEndpoints = async (params: EndpointListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_endpoints(params);
      setEndpoints(response.results);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const [endpointsResponse, servicesResponse] = await Promise.all([
          get_endpoints(filters),
          get_services(),
        ]);
        setEndpoints(endpointsResponse.results);
        setServices(servicesResponse.results);
      } catch (err) {
        setError((err as Error).message);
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

  const handleFilterChange = (key: keyof EndpointListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service ? service.name : serviceId;
  };

  const openCreateModal = () => {
    setEditingEndpoint(null);
    setFormData({
      service_id: services.length > 0 ? services[0].id : '',
      method: 'GET',
      path: '',
      java_implementation: null,
      auth_required: false,
      scope_required: null,
    });
    setShowModal(true);
  };

  const openEditModal = (endpoint: Endpoint) => {
    setEditingEndpoint(endpoint);
    setFormData({
      service_id: endpoint.service_id,
      method: endpoint.method,
      path: endpoint.path,
      java_implementation: endpoint.java_implementation,
      auth_required: endpoint.auth_required,
      scope_required: endpoint.scope_required,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingEndpoint) {
        const updated = await update_endpoint(editingEndpoint.id, {
          migration_status: editingEndpoint.migration_status,
          django_implementation: editingEndpoint.django_implementation,
          auth_required: formData.auth_required,
          scope_required: formData.scope_required,
        });
        setEndpoints(prev => prev.map(e => e.id === updated.id ? updated : e));
        setToast('Endpoint updated successfully');
      } else {
        const created = await create_endpoint(formData);
        setEndpoints(prev => [...prev, created]);
        setToast('Endpoint created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this endpoint?')) return;
    try {
      await delete_endpoint(id);
      setEndpoints(prev => prev.filter(e => e.id !== id));
      setToast('Endpoint deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<Endpoint>[] = [
    {
      key: 'service_id',
      header: 'Service',
      render: (value) => getServiceName(String(value)),
    },
    {
      key: 'method',
      header: 'Method',
      render: (value) => (
        <span className="pill" style={{ backgroundColor: 'var(--gray-100)', color: 'var(--gray-700)' }}>
          {String(value)}
        </span>
      ),
    },
    { key: 'path', header: 'Path' },
    {
      key: 'migration_status',
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-${value}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'auth_required',
      header: 'Auth Required',
      render: (value) => String(value) === 'true' ? 'Yes' : 'No',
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
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/endpoints/${row.id}`)}>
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
        <h1 className="page-title">Endpoints</h1>
        <p className="page-description">Manage API endpoints across all services</p>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Service</label>
          <select
            className="form-select"
            value={filters.service_id || ''}
            onChange={(e) => handleFilterChange('service_id', e.target.value)}
          >
            <option value="">All Services</option>
            {services.map(service => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Method</label>
          <select
            className="form-select"
            value={filters.method || ''}
            onChange={(e) => handleFilterChange('method', e.target.value)}
          >
            <option value="">All Methods</option>
            {HTTP_METHOD_OPTIONS.map(method => (
              <option key={method} value={method}>{method}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Migration Status</label>
          <select
            className="form-select"
            value={filters.migration_status || ''}
            onChange={(e) => handleFilterChange('migration_status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {MIGRATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Endpoint
        </button>
      </div>

      <DataTable
        data={endpoints}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No endpoints found."
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingEndpoint ? 'Edit Endpoint' : 'Create Endpoint'}
              </h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Service *</label>
                  <select
                    className="form-select"
                    value={formData.service_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, service_id: e.target.value }))}
                    required
                    disabled={!!editingEndpoint}
                  >
                    <option value="">Select Service</option>
                    {services.map(service => (
                      <option key={service.id} value={service.id}>{service.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Method *</label>
                  <select
                    className="form-select"
                    value={formData.method}
                    onChange={(e) => setFormData(prev => ({ ...prev, method: e.target.value as HttpMethod }))}
                    required
                    disabled={!!editingEndpoint}
                  >
                    {HTTP_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Path *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.path}
                    onChange={(e) => setFormData(prev => ({ ...prev, path: e.target.value }))}
                    placeholder="/api/v1/example"
                    required
                    disabled={!!editingEndpoint}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Java Implementation</label>
                  <textarea
                    className="form-textarea"
                    value={formData.java_implementation || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, java_implementation: e.target.value || null }))}
                    placeholder="Java controller method details..."
                  />
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={formData.auth_required}
                    onChange={(e) => setFormData(prev => ({ ...prev, auth_required: e.target.checked }))}
                  />
                  <label className="form-label">Authentication Required</label>
                </div>
                <div className="form-group">
                  <label className="form-label">Scope Required</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.scope_required || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, scope_required: e.target.value || null }))}
                    placeholder="read:users, write:orders"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingEndpoint ? 'Update' : 'Create')}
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

export default EndpointsPage;