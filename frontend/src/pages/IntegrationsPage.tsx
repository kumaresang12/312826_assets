import { useEffect, useState } from 'react'
import DataTable from '../components/DataTable'
import { get_integrations, create_integration, update_integration, delete_integration, sync_integration } from '../api-client'
import type { IntegrationResponse, IntegrationRequest, IntegrationListParams, SystemType, IntegrationStatus } from '../types'
import { SYSTEM_TYPE_OPTIONS, INTEGRATION_STATUS_OPTIONS } from '../types'

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<IntegrationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingIntegration, setEditingIntegration] = useState<IntegrationResponse | null>(null)
  const [syncingId, setSyncingId] = useState<string | null>(null)
  const [filters, setFilters] = useState<IntegrationListParams>({})

  const [createForm, setCreateForm] = useState<IntegrationRequest>({
    name: '',
    system_type: 'sis' as SystemType,
    endpoint_url: '',
    api_key: '',
    configuration: {},
    enabled: true
  })

  const [editForm, setEditForm] = useState<IntegrationRequest>({
    name: '',
    system_type: 'sis' as SystemType,
    endpoint_url: '',
    api_key: '',
    configuration: {},
    enabled: true
  })

  const loadIntegrations = async (params: IntegrationListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_integrations(params)
      setIntegrations(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadIntegrations(filters)
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof IntegrationListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined }
    setFilters(newFilters)
    loadIntegrations(newFilters)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      let config = createForm.configuration
      if (typeof config === 'string') {
        config = JSON.parse(config as string)
      }
      const newIntegration = await create_integration({
        ...createForm,
        configuration: config
      })
      setIntegrations([newIntegration, ...integrations])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        system_type: 'sis' as SystemType,
        endpoint_url: '',
        api_key: '',
        configuration: {},
        enabled: true
      })
      setToast('Integration created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingIntegration) return
    try {
      let config = editForm.configuration
      if (typeof config === 'string') {
        config = JSON.parse(config as string)
      }
      const updatedIntegration = await update_integration(editingIntegration.id, {
        ...editForm,
        configuration: config
      })
      setIntegrations(integrations.map(i => i.id === editingIntegration.id ? updatedIntegration : i))
      setEditingIntegration(null)
      setToast('Integration updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (integration: IntegrationResponse) => {
    if (!window.confirm('Are you sure you want to delete this integration?')) return
    try {
      await delete_integration(integration.id)
      setIntegrations(integrations.filter(i => i.id !== integration.id))
      setToast('Integration deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleSync = async (integration: IntegrationResponse) => {
    try {
      setSyncingId(integration.id)
      await sync_integration(integration.id)
      await loadIntegrations(filters)
      setToast('Sync triggered successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSyncingId(null)
    }
  }

  const handleToggleEnabled = async (integration: IntegrationResponse) => {
    try {
      const updatedIntegration = await update_integration(integration.id, {
        ...integration,
        enabled: !integration.enabled
      })
      setIntegrations(integrations.map(i => i.id === integration.id ? updatedIntegration : i))
      setToast(`Integration ${updatedIntegration.enabled ? 'enabled' : 'disabled'}`)
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (integration: IntegrationResponse) => {
    setEditingIntegration(integration)
    setEditForm({
      name: integration.name,
      system_type: integration.system_type,
      endpoint_url: integration.endpoint_url,
      api_key: '',
      configuration: integration.configuration,
      enabled: integration.enabled
    })
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Never'
    return new Date(dateStr).toLocaleDateString()
  }

  const columns = [
    { key: 'name' as keyof IntegrationResponse, header: 'Name' },
    { key: 'system_type' as keyof IntegrationResponse, header: 'System Type' },
    {
      key: 'status' as keyof IntegrationResponse,
      header: 'Status',
      render: (value: IntegrationResponse[keyof IntegrationResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'last_sync_at' as keyof IntegrationResponse,
      header: 'Last Sync',
      render: (value: IntegrationResponse[keyof IntegrationResponse]) => formatDate(value as string | null)
    },
    {
      key: 'enabled' as keyof IntegrationResponse,
      header: 'Enabled',
      render: (value: IntegrationResponse[keyof IntegrationResponse], row: IntegrationResponse) => (
        <div
          className={`toggle ${value ? 'active' : ''}`}
          onClick={() => handleToggleEnabled(row)}
        >
          <div className="toggle-handle" />
        </div>
      )
    },
    {
      key: 'id' as keyof IntegrationResponse,
      header: 'Actions',
      render: (value: IntegrationResponse[keyof IntegrationResponse], row: IntegrationResponse) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleSync(row)}
            disabled={syncingId === row.id}
          >
            {syncingId === row.id ? 'Syncing...' : 'Sync'}
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Integrations</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => loadIntegrations(filters)}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Integration
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">System Type</label>
          <select
            className="form-select"
            value={filters.system_type || ''}
            onChange={(e) => handleFilterChange('system_type', e.target.value)}
          >
            <option value="">All</option>
            {SYSTEM_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {INTEGRATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">Error: {error}</div>
        </div>
      )}

      <DataTable
        data={integrations}
        columns={columns}
        loading={loading}
        emptyMessage="No integrations found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Integration</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.name}
                      onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">System Type *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.system_type}
                      onChange={(e) => setCreateForm({...createForm, system_type: e.target.value as SystemType})}
                    >
                      {SYSTEM_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Endpoint URL *</label>
                    <input
                      type="url"
                      className="form-input"
                      required
                      value={createForm.endpoint_url}
                      onChange={(e) => setCreateForm({...createForm, endpoint_url: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">API Key</label>
                    <input
                      type="password"
                      className="form-input"
                      value={createForm.api_key}
                      onChange={(e) => setCreateForm({...createForm, api_key: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Configuration (JSON)</label>
                    <textarea
                      className="form-textarea"
                      value={typeof createForm.configuration === 'string' ? createForm.configuration : JSON.stringify(createForm.configuration, null, 2)}
                      onChange={(e) => setCreateForm({...createForm, configuration: e.target.value as any})}
                      placeholder="{}"
                    />
                  </div>
                  <div className="checkbox-wrapper">
                    <input
                      type="checkbox"
                      className="checkbox"
                      id="enabled"
                      checked={createForm.enabled}
                      onChange={(e) => setCreateForm({...createForm, enabled: e.target.checked})}
                    />
                    <label htmlFor="enabled" className="form-label">Enabled</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Integration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingIntegration && (
        <div className="modal-overlay" onClick={() => setEditingIntegration(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Integration</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">System Type *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.system_type}
                      onChange={(e) => setEditForm({...editForm, system_type: e.target.value as SystemType})}
                    >
                      {SYSTEM_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Endpoint URL *</label>
                    <input
                      type="url"
                      className="form-input"
                      required
                      value={editForm.endpoint_url}
                      onChange={(e) => setEditForm({...editForm, endpoint_url: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">API Key</label>
                    <input
                      type="password"
                      className="form-input"
                      value={editForm.api_key}
                      onChange={(e) => setEditForm({...editForm, api_key: e.target.value})}
                      placeholder="Leave blank to keep current"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Configuration (JSON)</label>
                    <textarea
                      className="form-textarea"
                      value={typeof editForm.configuration === 'string' ? editForm.configuration : JSON.stringify(editForm.configuration, null, 2)}
                      onChange={(e) => setEditForm({...editForm, configuration: e.target.value as any})}
                    />
                  </div>
                  <div className="checkbox-wrapper">
                    <input
                      type="checkbox"
                      className="checkbox"
                      id="edit-enabled"
                      checked={editForm.enabled}
                      onChange={(e) => setEditForm({...editForm, enabled: e.target.checked})}
                    />
                    <label htmlFor="edit-enabled" className="form-label">Enabled</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingIntegration(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Integration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}