import { useEffect, useState } from 'react'
import { get_deployments, create_deployment, update_deployment, get_services } from '../api-client'
import { ENVIRONMENT_OPTIONS, DEPLOYMENT_TYPE_OPTIONS, DEPLOYMENT_STATUS_OPTIONS } from '../types'
import type { DeploymentResponse, DeploymentRequest, DeploymentListParams, ServiceResponse } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([])
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DeploymentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDeployment, setEditingDeployment] = useState<DeploymentResponse | null>(null)
  const [formData, setFormData] = useState<DeploymentRequest>({
    service_id: '',
    environment: 'development',
    version: '',
    deployment_type: 'rolling',
    rollout_percentage: 100,
    notes: ''
  })

  const loadDeployments = async (params: DeploymentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_deployments(params)
      setDeployments(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadServices = async () => {
    try {
      const response = await get_services()
      setServices(response.items)
    } catch (e) {
      console.error('Failed to load services:', e)
    }
  }

  useEffect(() => {
    loadDeployments(filters)
  }, [filters])

  useEffect(() => {
    loadServices()
  }, [])

  const handleFilterChange = (key: keyof DeploymentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === 'All' ? undefined : value
    }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDeployment = await create_deployment(formData)
      setDeployments(prev => [...prev, newDeployment])
      setShowCreateModal(false)
      setFormData({
        service_id: '',
        environment: 'development',
        version: '',
        deployment_type: 'rolling',
        rollout_percentage: 100,
        notes: ''
      })
      setToast('Deployment created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDeployment) return
    try {
      const updatedDeployment = await update_deployment(editingDeployment.id, formData)
      setDeployments(prev => prev.map(d => d.id === updatedDeployment.id ? updatedDeployment : d))
      setShowEditModal(false)
      setEditingDeployment(null)
      setToast('Deployment updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const openEditModal = (deployment: DeploymentResponse) => {
    setEditingDeployment(deployment)
    setFormData({
      service_id: deployment.service_id,
      environment: deployment.environment,
      version: deployment.version,
      deployment_type: deployment.deployment_type,
      rollout_percentage: deployment.rollout_percentage,
      notes: deployment.notes
    })
    setShowEditModal(true)
  }

  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleString()
  }

  const columns: Column<DeploymentResponse>[] = [
    { key: 'service_name', header: 'Service' },
    { 
      key: 'environment', 
      header: 'Environment',
      render: (value) => (
        <span style={{ textTransform: 'capitalize' }}>
          {String(value)}
        </span>
      )
    },
    { key: 'version', header: 'Version' },
    { 
      key: 'deployment_type', 
      header: 'Type',
      render: (value) => (
        <span style={{ textTransform: 'capitalize' }}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'rollout_percentage', 
      header: 'Rollout',
      render: (value) => `${value}%`
    },
    { 
      key: 'started_at', 
      header: 'Started',
      render: (value) => formatDateTime(value as string | null)
    }
  ]

  if (loading) return <div className="loading">Loading deployments...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Deployments</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Deployment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Environment</label>
          <select 
            className="select"
            value={filters.environment || 'All'}
            onChange={(e) => handleFilterChange('environment', e.target.value)}
          >
            <option value="All">All</option>
            {ENVIRONMENT_OPTIONS.map(e => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || 'All'}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="All">All</option>
            {DEPLOYMENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={deployments}
          columns={columns}
          actions={(deployment) => (
            <>
              <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(deployment)}>
                Edit
              </button>
            </>
          )}
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Deployment</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Service <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.service_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, service_id: e.target.value }))}
                  >
                    <option value="">Select a service</option>
                    {services.map(service => (
                      <option key={service.id} value={service.id}>{service.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Environment <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.environment}
                    onChange={(e) => setFormData(prev => ({ ...prev, environment: e.target.value as any }))}
                  >
                    {ENVIRONMENT_OPTIONS.map(e => (
                      <option key={e} value={e}>{e}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Version <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.version}
                    onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deployment Type <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.deployment_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, deployment_type: e.target.value as any }))}
                  >
                    {DEPLOYMENT_TYPE_OPTIONS.map(t => (
                      <option key={t} value={t}>{t.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout Percentage <span className="form-required">*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    max="100"
                    value={formData.rollout_percentage}
                    onChange={(e) => setFormData(prev => ({ ...prev, rollout_percentage: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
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

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Deployment</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Service <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.service_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, service_id: e.target.value }))}
                  >
                    <option value="">Select a service</option>
                    {services.map(service => (
                      <option key={service.id} value={service.id}>{service.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Environment <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.environment}
                    onChange={(e) => setFormData(prev => ({ ...prev, environment: e.target.value as any }))}
                  >
                    {ENVIRONMENT_OPTIONS.map(e => (
                      <option key={e} value={e}>{e}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Version <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.version}
                    onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deployment Type <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.deployment_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, deployment_type: e.target.value as any }))}
                  >
                    {DEPLOYMENT_TYPE_OPTIONS.map(t => (
                      <option key={t} value={t}>{t.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Rollout Percentage <span className="form-required">*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    max="100"
                    value={formData.rollout_percentage}
                    onChange={(e) => setFormData(prev => ({ ...prev, rollout_percentage: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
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
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}