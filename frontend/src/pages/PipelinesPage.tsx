import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_pipelines, create_pipeline, update_pipeline, delete_pipeline } from '../api-client'
import type { PipelineResponse, PipelineRequest, PipelineListParams } from '../types'
import { PIPELINE_STATUS_OPTIONS, PIPELINE_TYPE_OPTIONS } from '../types'

export default function PipelinesPage() {
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingPipeline, setEditingPipeline] = useState<PipelineResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const [filters, setFilters] = useState<PipelineListParams>({})
  const [form, setForm] = useState<PipelineRequest>({
    name: '',
    description: '',
    type: 'batch',
    schedule_cron: '',
    status: 'active',
    java_class: '',
    python_dag: '',
    config_json: {}
  })

  const loadPipelines = async (params: PipelineListParams = {}) => {
    try {
      setError(null)
      const response = await get_pipelines(params)
      setPipelines(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPipelines(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof PipelineListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const openCreateModal = () => {
    setEditingPipeline(null)
    setForm({
      name: '',
      description: '',
      type: 'batch',
      schedule_cron: '',
      status: 'active',
      java_class: '',
      python_dag: '',
      config_json: {}
    })
    setShowModal(true)
  }

  const openEditModal = (pipeline: PipelineResponse) => {
    setEditingPipeline(pipeline)
    setForm({
      name: pipeline.name,
      description: pipeline.description,
      type: pipeline.type,
      schedule_cron: pipeline.schedule_cron,
      status: pipeline.status,
      java_class: pipeline.java_class || '',
      python_dag: pipeline.python_dag || '',
      config_json: pipeline.config_json
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        java_class: form.java_class || undefined,
        python_dag: form.python_dag || undefined
      }
      if (editingPipeline) {
        const updated = await update_pipeline(editingPipeline.id, payload)
        setPipelines(prev => prev.map(p => p.id === updated.id ? updated : p))
        setToast('Pipeline updated successfully')
      } else {
        const created = await create_pipeline(payload)
        setPipelines(prev => [...prev, created])
        setToast('Pipeline created successfully')
      }
      setShowModal(false)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return
    setDeleting(id)
    try {
      await delete_pipeline(id)
      setPipelines(prev => prev.filter(p => p.id !== id))
      setToast('Pipeline deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'type', 
      header: 'Type',
      render: (value) => (
        <span className={`status-pill type-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'schedule_cron', header: 'Schedule' },
    { 
      key: 'java_class', 
      header: 'Java Class',
      render: (value) => value ? String(value) : '-'
    },
    { 
      key: 'python_dag', 
      header: 'Python DAG',
      render: (value) => value ? String(value) : '-'
    }
  ]

  if (loading) {
    return <div className="loading">Loading pipelines...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-icon"
            onClick={() => loadPipelines(filters)}
            title="Refresh"
          >
            ↻
          </button>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add Pipeline
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            {PIPELINE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select 
            className="filter-select"
            value={filters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value)}
          >
            <option value="">All Types</option>
            {PIPELINE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text"
            className="filter-input"
            placeholder="Search pipelines"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="error">
          Error: {error}
        </div>
      )}

      <DataTable 
        data={pipelines}
        columns={columns}
        actions={(pipeline) => (
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button 
              className="btn btn-secondary btn-icon"
              onClick={() => openEditModal(pipeline)}
              title="Edit"
            >
              ✎
            </button>
            <button 
              className="btn btn-secondary btn-icon"
              onClick={() => handleDelete(pipeline.id)}
              disabled={deleting === pipeline.id}
              title="Delete"
            >
              {deleting === pipeline.id ? '...' : '🗑'}
            </button>
          </div>
        )}
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPipeline ? 'Edit Pipeline' : 'Create Pipeline'}
              </h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea 
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Type *</label>
                <select 
                  className="form-select"
                  value={form.type}
                  onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value as any }))}
                  required
                >
                  {PIPELINE_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Schedule (Cron) *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.schedule_cron}
                  onChange={(e) => setForm(prev => ({ ...prev, schedule_cron: e.target.value }))}
                  placeholder="0 0 * * *"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Java Class</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.java_class}
                  onChange={(e) => setForm(prev => ({ ...prev, java_class: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Python DAG</label>
                <input 
                  type="text"
                  className="form-input"
                  value={form.python_dag}
                  onChange={(e) => setForm(prev => ({ ...prev, python_dag: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Config JSON</label>
                <textarea 
                  className="form-textarea"
                  value={JSON.stringify(form.config_json, null, 2)}
                  onChange={(e) => {
                    try {
                      const parsed = JSON.parse(e.target.value)
                      setForm(prev => ({ ...prev, config_json: parsed }))
                    } catch {
                      // Invalid JSON, keep current value
                    }
                  }}
                  placeholder="{}"
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingPipeline ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}