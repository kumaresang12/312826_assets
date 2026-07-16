import { useState, useEffect } from 'react'
import { get_framework_configs, create_framework_config, update_framework_config, delete_framework_config } from '../api-client'
import type { FrameworkConfigResponse, FrameworkConfigRequest, FrameworkConfigListParams } from '../types'
import { CONFIG_TYPE_OPTIONS, ENVIRONMENT_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function FrameworkConfigsPage() {
  const [configs, setConfigs] = useState<FrameworkConfigResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingConfig, setEditingConfig] = useState<FrameworkConfigResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<FrameworkConfigListParams>({
    config_type: undefined,
    environment: undefined
  })
  const [formData, setFormData] = useState<FrameworkConfigRequest>({
    name: '',
    description: '',
    config_type: 'timeout',
    environment: 'dev',
    config_value: {},
    is_active: true
  })

  const loadConfigs = async (params: FrameworkConfigListParams = {}) => {
    try {
      setLoading(true)
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
      )
      const data = await get_framework_configs(cleanParams)
      setConfigs(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadConfigs(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof FrameworkConfigListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined }
    setFilters(newFilters)
  }

  const handleCreate = () => {
    setEditingConfig(null)
    setFormData({
      name: '',
      description: '',
      config_type: 'timeout',
      environment: 'dev',
      config_value: {},
      is_active: true
    })
    setShowModal(true)
  }

  const handleEdit = (config: FrameworkConfigResponse) => {
    setEditingConfig(config)
    setFormData({
      name: config.name,
      description: config.description || '',
      config_type: config.config_type,
      environment: config.environment,
      config_value: config.config_value,
      is_active: config.is_active
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) return
    try {
      await delete_framework_config(id)
      setConfigs(configs.filter(c => c.id !== id))
      setToast('Configuration deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleToggleActive = async (config: FrameworkConfigResponse) => {
    try {
      const updated = await update_framework_config(config.id, {
        ...config,
        is_active: !config.is_active
      })
      setConfigs(configs.map(c => c.id === updated.id ? updated : c))
      setToast(`Configuration ${updated.is_active ? 'activated' : 'deactivated'}`)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const configValue = typeof formData.config_value === 'string' 
        ? JSON.parse(formData.config_value as string)
        : formData.config_value

      const payload = {
        ...formData,
        config_value: configValue
      }

      if (editingConfig) {
        const updated = await update_framework_config(editingConfig.id, payload)
        setConfigs(configs.map(c => c.id === updated.id ? updated : c))
        setToast('Configuration updated successfully')
      } else {
        const created = await create_framework_config(payload)
        setConfigs([...configs, created])
        setToast('Configuration created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getConfigTypeBadgeClass = (configType: string): string => {
    switch (configType) {
      case 'timeout': return 'badge-timeout'
      case 'retry': return 'badge-retry'
      case 'threshold': return 'badge-threshold'
      case 'integration': return 'badge-integration'
      default: return 'badge-timeout'
    }
  }

  const getEnvironmentBadgeClass = (environment: string): string => {
    switch (environment) {
      case 'dev': return 'badge-dev'
      case 'staging': return 'badge-staging'
      case 'production': return 'badge-production'
      default: return 'badge-dev'
    }
  }

  const columns: Column<FrameworkConfigResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'config_type',
      header: 'Type',
      render: (value) => (
        <span className={`badge ${getConfigTypeBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'environment',
      header: 'Environment',
      render: (value) => (
        <span className={`badge ${getEnvironmentBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (value, row) => (
        <button
          className={`btn btn-sm ${value ? 'btn-success' : 'btn-secondary'}`}
          onClick={() => handleToggleActive(row)}
        >
          {value ? 'Active' : 'Inactive'}
        </button>
      )
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Framework Configuration</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Config
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Config Type</label>
          <select
            className="select"
            value={filters.config_type || ''}
            onChange={(e) => handleFilterChange('config_type', e.target.value)}
          >
            <option value="">All Types</option>
            {CONFIG_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Environment</label>
          <select
            className="select"
            value={filters.environment || ''}
            onChange={(e) => handleFilterChange('environment', e.target.value)}
          >
            <option value="">All Environments</option>
            {ENVIRONMENT_OPTIONS.map(env => (
              <option key={env} value={env}>{env}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">&nbsp;</label>
          <button className="btn btn-secondary" onClick={() => loadConfigs(filters)}>
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ background: 'rgba(239, 68, 68, 0.05)', borderColor: 'var(--danger)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={configs}
        columns={columns}
        loading={loading}
        emptyMessage="No framework configurations found. Create your first configuration to get started."
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingConfig ? 'Edit Configuration' : 'Create Configuration'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Config Type</label>
                  <select
                    className="form-select"
                    required
                    value={formData.config_type}
                    onChange={(e) => setFormData({ ...formData, config_type: e.target.value as any })}
                  >
                    {CONFIG_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Environment</label>
                  <select
                    className="form-select"
                    required
                    value={formData.environment}
                    onChange={(e) => setFormData({ ...formData, environment: e.target.value as any })}
                  >
                    {ENVIRONMENT_OPTIONS.map(env => (
                      <option key={env} value={env}>{env}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Config Value (JSON)</label>
                  <textarea
                    className="form-textarea"
                    required
                    placeholder='{"key": "value", "number": 123}'
                    value={typeof formData.config_value === 'string' ? formData.config_value : JSON.stringify(formData.config_value, null, 2)}
                    onChange={(e) => setFormData({ ...formData, config_value: e.target.value as any })}
                  />
                </div>
                <div className="form-group">
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    />
                    <label htmlFor="is_active">Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingConfig ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}