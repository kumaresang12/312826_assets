import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_parallel_runs, create_parallel_run, update_parallel_run, get_services } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { ParallelRunResponse, ParallelRunListParams, CreateParallelRunInput, UpdateParallelRunInput, ServiceResponse } from '../types'
import { PARALLEL_RUN_STATUS_OPTIONS, PARALLEL_RUN_ENVIRONMENT_OPTIONS } from '../types'

export default function ParallelRunsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [parallelRuns, setParallelRuns] = useState<ParallelRunResponse[]>([])
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingRun, setEditingRun] = useState<ParallelRunResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateParallelRunInput>({
    service_id: '',
    environment: 'staging',
    data_volume: 1000,
    configuration: {}
  })
  const [editForm, setEditForm] = useState<UpdateParallelRunInput>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [filters, setFilters] = useState<ParallelRunListParams>({
    service_id: searchParams.get('service_id') || undefined,
    status: searchParams.get('status') as any || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })

  useEffect(() => {
    const newParams = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        newParams.set(key, String(value))
      }
    })
    setSearchParams(newParams)
  }, [filters, setSearchParams])

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      const [runsData, servicesData] = await Promise.all([
        get_parallel_runs(filters),
        get_services({ page_size: 100 })
      ])
      setParallelRuns(runsData.items)
      setServices(servicesData.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId)
    return service?.name || 'Unknown'
  }

  const handleCreate = async () => {
    try {
      setSaving(true)
      await create_parallel_run(createForm)
      setShowCreateModal(false)
      setCreateForm({
        service_id: '',
        environment: 'staging',
        data_volume: 1000,
        configuration: {}
      })
      setToast('Parallel run created successfully')
      loadData()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (run: ParallelRunResponse) => {
    setEditingRun(run)
    setEditForm(run)
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!editingRun) return
    try {
      setSaving(true)
      await update_parallel_run(editingRun.id, editForm as any)
      setShowEditModal(false)
      setEditingRun(null)
      setToast('Parallel run updated successfully')
      loadData()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (run: ParallelRunResponse, newStatus: string) => {
    try {
      await update_parallel_run(run.id, { service_id: run.service_id, environment: run.environment, data_volume: run.data_volume, configuration: run.configuration })
      loadData()
      setToast('Status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const columns: Column<ParallelRunResponse>[] = [
    {
      key: 'service_id',
      header: 'Service',
      render: (value) => getServiceName(value as string)
    },
    { key: 'environment', header: 'Environment' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className={`pill ${row.status}`}
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
        >
          {PARALLEL_RUN_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'data_volume', header: 'Data Volume' },
    {
      key: 'data_consistency_score',
      header: 'Consistency Score',
      render: (value) => value ? `${value}%` : 'N/A'
    },
    {
      key: 'started_at',
      header: 'Started At',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="button" onClick={() => navigate(`/parallel-runs/${row.id}`)}>
            Details
          </button>
          <button className="icon-button" onClick={() => handleEdit(row)}>
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Parallel Runs</h1>
        <p className="page-subtitle">Manage validation parallel runs</p>
      </div>

      <div className="controls">
        <div className="filters">
          <select
            className="select"
            value={filters.service_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, service_id: e.target.value || undefined }))}
          >
            <option value="">All Services</option>
            {services.map(service => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Statuses</option>
            {PARALLEL_RUN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="button" onClick={loadData}>
          🔄 Refresh
        </button>
        <button className="button primary" onClick={() => setShowCreateModal(true)}>
          + Start Run
        </button>
      </div>

      <DataTable
        data={parallelRuns}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No parallel runs found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Start Parallel Run</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Service *</label>
              <select
                className="form-input"
                value={createForm.service_id}
                onChange={(e) => setCreateForm(prev => ({ ...prev, service_id: e.target.value }))}
              >
                <option value="">Select service</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>{service.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Environment *</label>
              <select
                className="form-input"
                value={createForm.environment}
                onChange={(e) => setCreateForm(prev => ({ ...prev, environment: e.target.value as any }))}
              >
                {PARALLEL_RUN_ENVIRONMENT_OPTIONS.map(env => (
                  <option key={env} value={env}>{env}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Data Volume *</label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={createForm.data_volume}
                onChange={(e) => setCreateForm(prev => ({ ...prev, data_volume: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (hours)</label>
              <input
                type="number"
                min="1"
                max="168"
                className="form-input"
                value={createForm.duration_hours || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, duration_hours: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Configuration (JSON)</label>
              <textarea
                className="form-textarea"
                value={JSON.stringify(createForm.configuration, null, 2)}
                onChange={(e) => {
                  try {
                    const config = JSON.parse(e.target.value)
                    setCreateForm(prev => ({ ...prev, configuration: config }))
                  } catch {
                    // Invalid JSON, ignore
                  }
                }}
              />
            </div>
            <div className="form-actions">
              <button className="button" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="button primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Starting...' : 'Start Run'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingRun && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Parallel Run</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Service *</label>
              <select
                className="form-input"
                value={editForm.service_id || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, service_id: e.target.value }))}
              >
                <option value="">Select service</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>{service.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Environment *</label>
              <select
                className="form-input"
                value={editForm.environment || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, environment: e.target.value as any }))}
              >
                <option value="">Select environment</option>
                {PARALLEL_RUN_ENVIRONMENT_OPTIONS.map(env => (
                  <option key={env} value={env}>{env}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Data Volume *</label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={editForm.data_volume || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, data_volume: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (hours)</label>
              <input
                type="number"
                min="1"
                max="168"
                className="form-input"
                value={editForm.duration_hours || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, duration_hours: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Configuration (JSON)</label>
              <textarea
                className="form-textarea"
                value={JSON.stringify(editForm.configuration || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const config = JSON.parse(e.target.value)
                    setEditForm(prev => ({ ...prev, configuration: config }))
                  } catch {
                    // Invalid JSON, ignore
                  }
                }}
              />
            </div>
            <div className="form-actions">
              <button className="button" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="button primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}