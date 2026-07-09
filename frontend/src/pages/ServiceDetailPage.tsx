import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_service, get_deployments, update_service } from '../api-client';
import type { ServiceResponse, DeploymentResponse, ServiceRequest } from '../types';
import { SERVICE_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceResponse | null>(null);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<ServiceRequest>({
    name: '',
    description: null,
    service_type: 'stateless',
    phase_id: '',
    migration_status: 'pending',
    legacy_component: null,
    target_framework: null,
    estimated_effort_days: null
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [serviceData, deploymentsData] = await Promise.all([
        get_service(id),
        get_deployments({ service_id: id })
      ]);
      setService(serviceData);
      setDeployments(deploymentsData.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEdit = async () => {
    if (!service) return;
    try {
      const updatedService = await update_service(service.id, form);
      setService(updatedService);
      setShowEditModal(false);
      setToast('Service updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = () => {
    if (!service) return;
    setForm({
      name: service.name,
      description: service.description,
      service_type: service.service_type,
      phase_id: service.phase_id,
      migration_status: service.migration_status,
      legacy_component: service.legacy_component,
      target_framework: service.target_framework,
      estimated_effort_days: service.estimated_effort_days
    });
    setShowEditModal(true);
  };

  const deploymentColumns: Column<DeploymentResponse>[] = [
    {
      key: 'environment',
      header: 'Environment',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    { key: 'version', header: 'Version' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    {
      key: 'rollout_percentage',
      header: 'Rollout',
      render: (value) => `${value}%`
    },
    {
      key: 'started_at',
      header: 'Started',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'completed_at',
      header: 'Completed',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) return <div className="loading">Loading service details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!service) return <div className="error">Service not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{service.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/services')}>
            Back to Services
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit Service
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Service Type</div>
          <div className="detail-value">
            <span className={`badge badge-${service.service_type}`}>{service.service_type}</span>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Migration Status</div>
          <div className="detail-value">
            <span className={`badge badge-${service.migration_status}`}>{service.migration_status}</span>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Phase</div>
          <div className="detail-value">{service.phase_name}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Estimated Effort</div>
          <div className="detail-value">{service.estimated_effort_days ? `${service.estimated_effort_days} days` : '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Deployments</div>
          <div className="detail-value">{service.deployment_count}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(service.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      {service.description && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-header">
            <h3>Description</h3>
          </div>
          <div className="card-body">
            {service.description}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
        {service.legacy_component && (
          <div className="card">
            <div className="card-header">
              <h3>Legacy Component</h3>
            </div>
            <div className="card-body">
              {service.legacy_component}
            </div>
          </div>
        )}

        {service.target_framework && (
          <div className="card">
            <div className="card-header">
              <h3>Target Framework</h3>
            </div>
            <div className="card-body">
              {service.target_framework}
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Deployments ({deployments.length})</h3>
        </div>
        <div className="card-body">
          <DataTable
            data={deployments}
            columns={deploymentColumns}
            emptyMessage="No deployments for this service."
          />
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Service Type *</label>
                  <select
                    className="form-control"
                    value={form.service_type}
                    onChange={(e) => setForm({ ...form, service_type: e.target.value as any })}
                  >
                    {SERVICE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Migration Status *</label>
                  <select
                    className="form-control"
                    value={form.migration_status}
                    onChange={(e) => setForm({ ...form, migration_status: e.target.value as any })}
                  >
                    {MIGRATION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Legacy Component</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.legacy_component || ''}
                  onChange={(e) => setForm({ ...form, legacy_component: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Framework</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.target_framework || ''}
                  onChange={(e) => setForm({ ...form, target_framework: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Effort (Days)</label>
                <input
                  type="number"
                  className="form-control"
                  value={form.estimated_effort_days || ''}
                  onChange={(e) => setForm({ ...form, estimated_effort_days: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update
              </button>
            </div>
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