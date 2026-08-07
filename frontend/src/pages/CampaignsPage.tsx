import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { Campaign, CampaignCreate, CampaignUpdate, CampaignListParams, CampaignType, CampaignStatus } from '../types'
import { CAMPAIGN_TYPE_OPTIONS, CAMPAIGN_STATUS_OPTIONS } from '../types'
import { get_campaigns, create_campaign, update_campaign, delete_campaign } from '../api-client'

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null)
  const [filters, setFilters] = useState<CampaignListParams>({})
  const [form, setForm] = useState<CampaignCreate>({
    name: '',
    description: null,
    type: 'welcome',
    triggers: [],
    constraints: null,
    flow_steps: []
  })

  const loadData = async (params: CampaignListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_campaigns(params)
      setCampaigns(response.campaigns)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newCampaign = await create_campaign(form)
      setCampaigns([...campaigns, newCampaign])
      setShowCreateModal(false)
      setForm({
        name: '',
        description: null,
        type: 'welcome',
        triggers: [],
        constraints: null,
        flow_steps: []
      })
      setToast('Campaign created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCampaign) return
    try {
      const updatedCampaign = await update_campaign(editingCampaign.id, form as CampaignUpdate)
      setCampaigns(campaigns.map(c => c.id === editingCampaign.id ? updatedCampaign : c))
      setEditingCampaign(null)
      setToast('Campaign updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this campaign?')) return
    try {
      await delete_campaign(id)
      setCampaigns(campaigns.filter(c => c.id !== id))
      setToast('Campaign deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (campaign: Campaign, newStatus: CampaignStatus) => {
    try {
      const updatedCampaign = await update_campaign(campaign.id, { status: newStatus })
      setCampaigns(campaigns.map(c => c.id === campaign.id ? updatedCampaign : c))
      setToast('Campaign status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (campaign: Campaign) => {
    setEditingCampaign(campaign)
    setForm({
      name: campaign.name,
      description: campaign.description,
      type: campaign.type,
      triggers: campaign.triggers,
      constraints: campaign.constraints,
      flow_steps: campaign.flow_steps
    })
  }

  const getStatusBadgeClass = (status: CampaignStatus) => {
    switch (status) {
      case 'draft': return 'badge-gray'
      case 'active': return 'badge-green'
      case 'paused': return 'badge-yellow'
      case 'completed': return 'badge-blue'
      default: return 'badge-gray'
    }
  }

  const columns: Column<Campaign>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`badge ${getStatusBadgeClass(value as CampaignStatus)}`}
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as CampaignStatus)}
          style={{ border: 'none', background: 'transparent' }}
        >
          {CAMPAIGN_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Campaigns</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Campaign
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as CampaignStatus || undefined })}
          >
            <option value="">All Statuses</option>
            {CAMPAIGN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Type</label>
          <select
            className="form-select"
            value={filters.type || ''}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as CampaignType || undefined })}
          >
            <option value="">All Types</option>
            {CAMPAIGN_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          🔄 Refresh
        </button>
      </div>

      <DataTable
        data={campaigns}
        columns={columns}
        loading={loading}
        emptyMessage="No campaigns found"
      />

      {(showCreateModal || editingCampaign) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCampaign ? 'Edit Campaign' : 'Create Campaign'}
              </h2>
              <button
                className="icon-btn"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingCampaign(null)
                }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={editingCampaign ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select
                      className="form-select"
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value as CampaignType })}
                      required
                    >
                      {CAMPAIGN_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={form.description || ''}
                      onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                      rows={3}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Triggers (JSON Array) *</label>
                    <textarea
                      className="form-textarea"
                      value={JSON.stringify(form.triggers)}
                      onChange={(e) => {
                        try {
                          setForm({ ...form, triggers: JSON.parse(e.target.value) })
                        } catch {}
                      }}
                      rows={3}
                      placeholder='["form_submit", "email_click"]'
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Flow Steps (JSON Array) *</label>
                    <textarea
                      className="form-textarea"
                      value={JSON.stringify(form.flow_steps)}
                      onChange={(e) => {
                        try {
                          setForm({ ...form, flow_steps: JSON.parse(e.target.value) })
                        } catch {}
                      }}
                      rows={4}
                      placeholder='[{"type": "email", "template": "welcome"}]'
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingCampaign(null)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCampaign ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}