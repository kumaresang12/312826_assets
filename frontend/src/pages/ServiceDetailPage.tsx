import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_service, get_endpoints, create_endpoint, update_service } from '../api-client'
import type { Service, Endpoint, EndpointCreate, ServiceUpdate } from '../types'
import { SERVICE_STATUS_OPTIONS, HTTP_METHOD_OPTIONS } from '../types'

function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<Service | null>(null);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEndpointModal, setShowEndpointModal] = useState(false);
  const [editFormData, setEditFormData] = useState<ServiceUpdate>({});
  const [endpointFormData, setEndpointFormData] = useState<EndpointCreate>({
    service_id: id || '',
    method: 'GET',
    path: '',
    java_implementation: null,
    auth_required: false,
    scope_required: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [serviceData, endpointsData] = await Promise.all([
          get_service(id),
          get_endpoints({ service_id: id }),
        ]);
        setService(serviceData);
        setEndpoints(endpointsData.results);
        setEditFormData({
          name: serviceData.name,
          status: serviceData.status,
          migrated_endpoints: serviceData.migrated_endpoints,
          description: serviceData.description,
          django_version: serviceData.django_version,
        });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    
    setSubmitting(true);
    try {
      const updated = await update_service(id, editFormData);
      setService(updated);
      setShowEditModal(false);
      setToast('Service updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEndpointSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_endpoint(endpointFormData);
      setEndpoints(prev => [...prev, created]);
      setShowEndpointModal(false);
      setEndpointFormData({
        service_id: id || '',
        method: 'GET',
        path: '',
        java_implementation: null,
        auth_required: false,
        scope_required: null,
      });
      setToast('Endpoint created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Service Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p>Loading service details...</p>
        </div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Service Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="error-message">{error || 'Service not found'}</div>
      </div>
    );
  }

  const endpointColumns: Column<Endpoint>[] = [
    {
      key: 'method',
      header: 'Method',
      render: (value) => (
        <span className="pill pill-secondary" style={{ backgroundColor: 'var(--gray-100)', color: 'var(--gray-700)' }}>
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
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/endpoints/${row.id}`)}>
          Details
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">{service.name}</h1>
          <p className="page-description">Service details and endpoints</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit Service
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">Type</div>
          <div className="detail-value">
            <span className={`pill pill-${service.type}`}>{service.type}</span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`pill pill-${service.status}`}>{service.status}</span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Java Endpoints</div>
          <div className="detail-value">{service.java_endpoints}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Migrated Endpoints</div>
          <div className="detail-value">{service.migrated_endpoints}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Progress</div>
          <div className="detail-value">
            {service.java_endpoints > 0 ? Math.round((service.migrated_endpoints / service.java_endpoints) * 100) : 0}%
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Spring Version</div>
          <div className="detail-value">{service.spring_version || 'Not specified'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Django Version</div>
          <div className="detail-value">{service.django_version || 'Not specified'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(service.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      {service.description && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h3 className="card-title">Description</h3>
          </div>
          <div className="card-content">
            <p>{service.description}</p>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="card-title">Endpoints ({endpoints.length})</h3>
          <button className="btn btn-primary" onClick={() => setShowEndpointModal(true)}>
            + Add Endpoint
          </button>
        </div>
        <div className="card-content" style={{ padding: 0 }}>
          <DataTable
            data={endpoints}
            columns={endpointColumns}
            emptyMessage="No endpoints found for this service."
          />
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowEditModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editFormData.name || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editFormData.status || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {SERVICE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Migrated Endpoints</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editFormData.migrated_endpoints || 0}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, migrated_endpoints: Number(e.target.value) }))}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editFormData.description || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, description: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Django Version</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editFormData.django_version || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, django_version: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEndpointModal && (
        <div className="modal-overlay" onClick={() => setShowEndpointModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Endpoint</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowEndpointModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleEndpointSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Method *</label>
                  <select
                    className="form-select"
                    value={endpointFormData.method}
                    onChange={(e) => setEndpointFormData(prev => ({ ...prev, method: e.target.value as any }))}
                    required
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
                    value={endpointFormData.path}
                    onChange={(e) => setEndpointFormData(prev => ({ ...prev, path: e.target.value }))}
                    placeholder="/api/v1/example"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Java Implementation</label>
                  <textarea
                    className="form-textarea"
                    value={endpointFormData.java_implementation || ''}
                    onChange={(e) => setEndpointFormData(prev => ({ ...prev, java_implementation: e.target.value || null }))}
                    placeholder="Java controller method details..."
                  />
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={endpointFormData.auth_required}
                    onChange={(e) => setEndpointFormData(prev => ({ ...prev, auth_required: e.target.checked }))}
                  />
                  <label className="form-label">Authentication Required</label>
                </div>
                <div className="form-group">
                  <label className="form-label">Scope Required</label>
                  <input
                    type="text"
                    className="form-input"
                    value={endpointFormData.scope_required || ''}
                    onChange={(e) => setEndpointFormData(prev => ({ ...prev, scope_required: e.target.value || null }))}
                    placeholder="read:users, write:orders"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEndpointModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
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

export default ServiceDetailPage;