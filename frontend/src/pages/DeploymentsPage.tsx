import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_deployments, create_deployment, list_services } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DeploymentResponse, DeploymentCreate, DeploymentListParams, ServiceResponse } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, DEPLOYMENT_TYPE_OPTIONS } from '../types';
export default function DeploymentsPage() {
  const navigate = useNavigate();
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DeploymentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DeploymentCreate>({
    service_id: '',
    image_tag: '',
    deployment_type: 'standard',
    canary_weight: 10,
    description: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: DeploymentListParams) => {
    try {
      setLoading(true);
      setError(null);
      const res = await list_deployments({ ...params, page, page_size: pageSize });
      setDeployments(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadServices = async () => {
    try {
      const res = await list_services({ page_size: 100 });
      setServices(res.items);
    } catch (e) {
      console.error('Failed to load services', e);
    }
  };
  useEffect(() => {
    loadServices();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof DeploymentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreateModal = () => {
    setForm({
      service_id: '',
      image_tag: '',
      deployment_type: 'standard',
      canary_weight: 10,
      description: ''
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: DeploymentCreate = {
        service_id: form.service_id,
        image_tag: form.image_tag,
        deployment_type: form.deployment_type,
        description: form.description || undefined
      };
      if (form.deployment_type === 'canary') {
        payload.canary_weight = form.canary_weight;
      }
      const created = await create_deployment(payload);
      setDeployments(deps => [created, ...deps]);
      setShowModal(false);
      setToast('Deployment created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<DeploymentResponse>[] = [
    { key: 'service_name', header: 'Service' },
    { key: 'image_tag', header: 'Image Tag' },
    {
      key: 'deployment_type',
      header: 'Type',
      render: (_, row) => <span className={`badge badge-${row.deployment_type}`}>{row.deployment_type}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => <span className={`pill pill-${row.status}`}>{row.status}</span>
    },
    {
      key: 'canary_weight',
      header: 'Canary %',
      render: v => v !== null ? `${v}%` : '-'
    },
    {
      key: 'error_rate',
      header: 'Error Rate',
      render: v => v !== null ? `${(v as number).toFixed(2)}%` : '-'
    },
    {
      key: 'latency_p99_ms',
      header: 'P99 Latency',
      render: v => v !== null ? `${v}ms` : '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: v => new Date(v as string).toLocaleString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/deployments/${row.id}`)} title="View">👁️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Deployment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Service</label>
          <select
            className="filter-select"
            onChange={e => handleFilterChange('service_id', e.target.value)}
          >
            <option value="">All</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="filter-select"
            onChange={e => handleFilterChange('deployment_type', e.target.value)}
          >
            <option value="">All</option>
            {DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <>
            <DataTable data={deployments} columns={columns} keyExtractor={r => r.id} />
            <div className="pagination">
              <span className="pagination-info">
                Showing {deployments.length} of {total} deployments
              </span>
              <div className="pagination-controls">
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page * pageSize >= total}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Deployment</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Service <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={form.service_id}
                    onChange={e => setForm(f => ({ ...f, service_id: e.target.value }))}
                    required
                  >
                    <option value="">Select service...</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Image Tag <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.image_tag}
                    onChange={e => setForm(f => ({ ...f, image_tag: e.target.value }))}
                    placeholder="e.g., v1.2.3"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deployment Type <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={form.deployment_type}
                    onChange={e => setForm(f => ({ ...f, deployment_type: e.target.value as typeof form.deployment_type }))}
                    required
                  >
                    {DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                {form.deployment_type === 'canary' && (
                  <div className="form-group">
                    <label className="form-label">Canary Weight (%)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.canary_weight}
                      onChange={e => setForm(f => ({ ...f, canary_weight: Number(e.target.value) }))}
                      min={1}
                      max={50}
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Deployment notes..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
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