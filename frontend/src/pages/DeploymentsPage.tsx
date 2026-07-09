import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_deployments, get_services, create_deployment, update_deployment, delete_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentRequest, DeploymentListParams, ServiceResponse } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDeployment, setEditingDeployment] = useState<DeploymentResponse | null>(null);
  const [form, setForm] = useState<DeploymentRequest>({
    service_id: '',
    environment: 'dev',
    version: '',
    status: 'pending',
    deployment_notes: null,
    rollout_percentage: 100
  });
  const [filters, setFilters] = useState<DeploymentListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: DeploymentListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const [deploymentsData, servicesData] = await Promise.all([
        get_deployments(params),
        get_services({ page_size: 1000 })
      ]);
      setDeployments(deploymentsData.items);
      setServices(servicesData.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleCreate = async () => {
    try {
      const newDeployment = await create_deployment(form);
      setDeployments([...deployments, newDeployment]);
      setShowModal(false);
      resetForm();
      setToast('Deployment created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editingDeployment) return;
    try {
      const updatedDeployment = await update_deployment(editingDeployment.id, form);
      setDeployments(deployments.map(d => d.id === editingDeployment.id ? updatedDeployment : d));
      setShowModal(false);
      setEditingDeployment(null);
      setToast('Deployment updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this deployment?')) return;
    try {
      await delete_deployment(id);
      setDeployments(deployments.filter(d => d.id !== id));
      setToast('Deployment deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      service_id: '',
      environment: 'dev',
      version: '',
      status: 'pending',
      deployment_notes: null,
      rollout_percentage: 100
    });
  };

  const openCreateModal = () => {
    setEditingDeployment(null);
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (deployment: DeploymentResponse) => {
    setEditingDeployment(deployment);
    setForm({
      service_id: deployment.service_id,
      environment: deployment.environment,
      version: deployment.version,
      status: deployment.status,
      deployment_notes: deployment.deployment_notes,
      rollout_percentage: deployment.rollout_percentage
    });
    setShowModal(true);
  };

  const handleEnvironmentFilter = (env: string, checked: boolean) => {
    const currentEnvs = filters.environment || [];
    let newEnvs: string[];
    
    if (checked) {
      newEnvs = [...currentEnvs, env];
    } else {
      newEnvs = currentEnvs.filter(e => e !== env);
    }
    
    setFilters({ ...filters, environment: newEnvs.length > 0 ? newEnvs : undefined });
  };

  const columns: Column<DeploymentResponse>[] = [
    { key: 'service_name', header: 'Service Name' },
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
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: '60px' }}>
            <div className="progress-fill" style={{ width: `${value}%` }}></div>
          </div>
          <span>{value}%</span>
        </div>
      )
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
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Deployment
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Environment</label>
          <div className="checkbox-group">
            {ENVIRONMENT_OPTIONS.map(env => (
              <div key={env} className="checkbox-item">
                <input
                  type="checkbox"
                  checked={(filters.environment || []).includes(env)}
                  onChange={(e) => handleEnvironmentFilter(env, e.target.checked)}
                />
                <span className={`badge badge-${env}`}>{env}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-control"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {DEPLOYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Service</label>
          <select
            className="form-control"
            value={filters.service_id || ''}
            onChange={(e) => setFilters({ ...filters, service_id: e.target.value || undefined })}
          >
            <option value="">All</option>
            {services.map(service => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={deployments}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No deployments found."
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingDeployment ? 'Edit Deployment' : 'Create Deployment'}
              </h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-control"
                  value={form.service_id}
                  onChange={(e) => setForm({ ...form, service_id: e.target.value })}
                >
                  <option value="">Select a service</option>
                  {services.map(service => (
                    <option key={service.id} value={service.id}>{service.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Environment *</label>
                  <select
                    className="form-control"
                    value={form.environment}
                    onChange={(e) => setForm({ ...form, environment: e.target.value as any })}
                  >
                    {ENVIRONMENT_OPTIONS.map(env => (
                      <option key={env} value={env}>{env}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-control"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  >
                    {DEPLOYMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Version *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.version}
                    onChange={(e) => setForm({ ...form, version: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout Percentage</label>
                  <input
                    type="number"
                    className="form-control"
                    min="0"
                    max="100"
                    value={form.rollout_percentage}
                    onChange={(e) => setForm({ ...form, rollout_percentage: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Deployment Notes</label>
                <textarea
                  className="form-control"
                  value={form.deployment_notes || ''}
                  onChange={(e) => setForm({ ...form, deployment_notes: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={editingDeployment ? handleEdit : handleCreate}>
                {editingDeployment ? 'Update' : 'Create'}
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