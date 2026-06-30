import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_service, update_service, create_deployment, list_services } from '../api-client';
import type { ServiceResponse, ServiceUpdate, DeploymentCreate } from '../types';
import { DEPLOYMENT_TYPE_OPTIONS } from '../types';
export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [service, setService] = useState<ServiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [editForm, setEditForm] = useState<ServiceUpdate>({});
  const [deployForm, setDeployForm] = useState<DeploymentCreate>({
    service_id: '',
    image_tag: '',
    deployment_type: 'standard',
    canary_weight: 10,
    description: ''
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await get_service(id);
        setService(data);
        setDeployForm(f => ({ ...f, service_id: data.id }));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!service) return;
    setEditForm({
      task_definition_arn: service.task_definition_arn,
      desired_count: service.desired_count,
      min_tasks: service.min_tasks,
      max_tasks: service.max_tasks,
      cpu_threshold: service.cpu_threshold,
      memory_threshold: service.memory_threshold,
      health_check_path: service.health_check_path,
      port: service.port
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service) return;
    setSubmitting(true);
    try {
      const updated = await update_service(service.id, editForm);
      setService(updated);
      setShowEditModal(false);
      setToast('Service updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeploySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: DeploymentCreate = {
        service_id: deployForm.service_id,
        image_tag: deployForm.image_tag,
        deployment_type: deployForm.deployment_type,
        description: deployForm.description || undefined
      };
      if (deployForm.deployment_type === 'canary') {
        payload.canary_weight = deployForm.canary_weight;
      }
      await create_deployment(payload);
      setShowDeployModal(false);
      setToast('Deployment started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading service...</div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!service) {
    return <div className="error-message">Service not found</div>;
  }
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{service.name}</h1>
          <span className={`pill pill-${service.status}`}>{service.status}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowDeployModal(true)}>New Deployment</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-item-label">Service ID</div>
              <div className="detail-item-value">{service.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Cluster ARN</div>
              <div className="detail-item-value" style={{ wordBreak: 'break-all' }}>{service.cluster_arn}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Task Definition ARN</div>
              <div className="detail-item-value" style={{ wordBreak: 'break-all' }}>{service.task_definition_arn}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Tasks</div>
              <div className="detail-item-value">{service.running_count} / {service.desired_count}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Min / Max Tasks</div>
              <div className="detail-item-value">{service.min_tasks} / {service.max_tasks}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Port</div>
              <div className="detail-item-value">{service.port}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">CPU Threshold</div>
              <div className="detail-item-value">{service.cpu_threshold}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Memory Threshold</div>
              <div className="detail-item-value">{service.memory_threshold}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Health Check Path</div>
              <div className="detail-item-value">{service.health_check_path}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Availability Zones</div>
              <div className="detail-item-value">{service.availability_zones.join(', ') || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Last Deployment</div>
              <div className="detail-item-value">{service.last_deployment_at ? new Date(service.last_deployment_at).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Created At</div>
              <div className="detail-item-value">{new Date(service.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Service</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Task Definition ARN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.task_definition_arn || ''}
                    onChange={e => setEditForm(f => ({ ...f, task_definition_arn: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Desired Count</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.desired_count || ''}
                    onChange={e => setEditForm(f => ({ ...f, desired_count: Number(e.target.value) }))}
                    min={1}
                    max={20}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Min Tasks</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.min_tasks || ''}
                    onChange={e => setEditForm(f => ({ ...f, min_tasks: Number(e.target.value) }))}
                    min={1}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Tasks</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.max_tasks || ''}
                    onChange={e => setEditForm(f => ({ ...f, max_tasks: Number(e.target.value) }))}
                    min={1}
                    max={20}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CPU Threshold (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.cpu_threshold || ''}
                    onChange={e => setEditForm(f => ({ ...f, cpu_threshold: Number(e.target.value) }))}
                    min={10}
                    max={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Memory Threshold (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.memory_threshold || ''}
                    onChange={e => setEditForm(f => ({ ...f, memory_threshold: Number(e.target.value) }))}
                    min={10}
                    max={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Health Check Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.health_check_path || ''}
                    onChange={e => setEditForm(f => ({ ...f, health_check_path: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Port</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.port || ''}
                    onChange={e => setEditForm(f => ({ ...f, port: Number(e.target.value) }))}
                    min={1}
                    max={65535}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDeployModal && (
        <div className="modal-overlay" onClick={() => setShowDeployModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Deployment</h2>
              <button className="modal-close" onClick={() => setShowDeployModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleDeploySubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Service</label>
                  <input type="text" className="form-input" value={service.name} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label">Image Tag <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={deployForm.image_tag}
                    onChange={e => setDeployForm(f => ({ ...f, image_tag: e.target.value }))}
                    placeholder="e.g., v1.2.3"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deployment Type <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={deployForm.deployment_type}
                    onChange={e => setDeployForm(f => ({ ...f, deployment_type: e.target.value as typeof deployForm.deployment_type }))}
                    required
                  >
                    {DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                {deployForm.deployment_type === 'canary' && (
                  <div className="form-group">
                    <label className="form-label">Canary Weight (%)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={deployForm.canary_weight}
                      onChange={e => setDeployForm(f => ({ ...f, canary_weight: Number(e.target.value) }))}
                      min={1}
                      max={50}
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={deployForm.description}
                    onChange={e => setDeployForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Deployment notes..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDeployModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Deploying...' : 'Deploy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}