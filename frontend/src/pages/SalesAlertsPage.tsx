import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { SalesAlert, SalesAlertCreate, SalesAlertListParams, AlertStatus, AlertType, Lead } from '../types'
import { ALERT_STATUS_OPTIONS, ALERT_TYPE_OPTIONS } from '../types'
import { get_sales_alerts, create_sales_alert, update_sales_alert, get_leads } from '../api-client'

const TERRITORY_OPTIONS = ['US-CA', 'US-NY', 'UK']

export default function SalesAlertsPage() {
  const [alerts, setAlerts] = useState<SalesAlert[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filters, setFilters] = useState<SalesAlertListParams>({})
  const [acknowledging, setAcknowledging] = useState<string | null>(null)
  const [form, setForm] = useState<SalesAlertCreate>({
    lead_id: '',
    alert_type: 'demo_request',
    territory: 'US-CA',
    assigned_to: null,
    message: null,
    metadata: null
  })

  const loadData = async (params: SalesAlertListParams = {}) => {
    try {
      setLoading(true)
      const [alertsResponse, leadsResponse] = await Promise.all([
        get_sales_alerts(params),
        get_leads({ page_size: 100 })
      ])
      setAlerts(alertsResponse.alerts)
      setLeads(leadsResponse.leads)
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
      const newAlert = await create_sales_alert(form)
      setAlerts([...alerts, newAlert])
      setShowCreateModal(false)
      setForm({
        lead_id: '',
        alert_type: 'demo_request',
        territory: 'US-CA',
        assigned_to: null,
        message: null,
        metadata: null
      })
      setToast('Sales alert created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (alert: SalesAlert, newStatus: AlertStatus) => {
    try {
      const updateData: any = { status: newStatus }
      if (newStatus === 'acknowledged') {
        updateData.acknowledged_at = new Date().toISOString()
      }
      const updatedAlert = await update_sales_alert(alert.id, updateData)
      setAlerts(alerts.map(a => a.id === alert.id ? updatedAlert : a))
      setToast('Alert status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleAcknowledge = async (alertId: string) => {
    setAcknowledging(alertId)
    try {
      const updatedAlert = await update_sales_alert(alertId, {
        status: 'acknowledged',
        acknowledged_at: new Date().toISOString()
      })
      setAlerts(alerts.map(a => a.id === alertId ? updatedAlert : a))
      setToast('Alert acknowledged')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setAcknowledging(null)
    }
  }

  const getLeadName = (leadId: string) => {
    const lead = leads.find(l => l.id === leadId)
    return lead ? `${lead.first_name} ${lead.last_name}` : 'Unknown Lead'
  }

  const getLeadCompany = (leadId: string) => {
    const lead = leads.find(l => l.id === leadId)
    return lead?.company || 'Unknown Company'
  }

  const getStatusBadgeClass = (status: AlertStatus) => {
    switch (status) {
      case 'pending': return 'badge-gray'
      case 'sent': return 'badge-blue'
      case 'acknowledged': return 'badge-green'
      case 'failed': return 'badge-red'
      default: return 'badge-gray'
    }
  }

  const getTypeBadgeClass = (type: AlertType) => {
    switch (type) {
      case 'demo_request': return 'badge-blue'
      case 'email_reply': return 'badge-green'
      case 'high_score': return 'badge-purple'
      case 'pricing_visit': return 'badge-orange'
      case 'high_value_account': return 'badge-gold'
      default: return 'badge-gray'
    }
  }

  const columns: Column<SalesAlert>[] = [
    {
      key: 'alert_type',
      header: 'Type',
      render: (value) => (
        <span className={`badge ${getTypeBadgeClass(value as AlertType)}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'lead_id',
      header: 'Lead Name',
      render: (value) => getLeadName(value as string)
    },
    {
      key: 'lead_id',
      header: 'Company',
      render: (value) => getLeadCompany(value as string)
    },
    { key: 'territory', header: 'Territory' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`badge ${getStatusBadgeClass(value as AlertStatus)}`}
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as AlertStatus)}
          style={{ border: 'none', background: 'transparent' }}
        >
          {ALERT_STATUS_OPTIONS.map(status => (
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
          {row.status === 'sent' && (
            <button
              className="btn btn-success"
              onClick={() => handleAcknowledge(row.id)}
              disabled={acknowledging === row.id}
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              {acknowledging === row.id ? 'Acknowledging...' : 'Acknowledge'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sales Alerts</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Create Alert
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as AlertStatus || undefined })}
          >
            <option value="">All Statuses</option>
            {ALERT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Alert Type</label>
          <select
            className="form-select"
            value={filters.alert_type || ''}
            onChange={(e) => setFilters({ ...filters, alert_type: e.target.value as AlertType || undefined })}
          >
            <option value="">All Types</option>
            {ALERT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Territory</label>
          <select
            className="form-select"
            value={filters.territory || ''}
            onChange={(e) => setFilters({ ...filters, territory: e.target.value || undefined })}
          >
            <option value="">All Territories</option>
            {TERRITORY_OPTIONS.map(territory => (
              <option key={territory} value={territory}>{territory}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          🔄 Refresh
        </button>
      </div>

      <DataTable
        data={alerts}
        columns={columns}
        loading={loading}
        emptyMessage="No sales alerts found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Sales Alert</h2>
              <button
                className="icon-btn"
                onClick={() => setShowCreateModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label className="form-label">Lead *</label>
                    <select
                      className="form-select"
                      value={form.lead_id}
                      onChange={(e) => setForm({ ...form, lead_id: e.target.value })}
                      required
                    >
                      <option value="">Select Lead</option>
                      {leads.map(lead => (
                        <option key={lead.id} value={lead.id}>
                          {lead.first_name} {lead.last_name} ({lead.company})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Alert Type *</label>
                    <select
                      className="form-select"
                      value={form.alert_type}
                      onChange={(e) => setForm({ ...form, alert_type: e.target.value as AlertType })}
                      required
                    >
                      {ALERT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Territory *</label>
                    <select
                      className="form-select"
                      value={form.territory}
                      onChange={(e) => setForm({ ...form, territory: e.target.value })}
                      required
                    >
                      {TERRITORY_OPTIONS.map(territory => (
                        <option key={territory} value={territory}>{territory}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Assigned To</label>
                    <input
                      type="email"
                      className="form-input"
                      value={form.assigned_to || ''}
                      onChange={(e) => setForm({ ...form, assigned_to: e.target.value || null })}
                      placeholder="sales@example.com"
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Message</label>
                    <textarea
                      className="form-textarea"
                      value={form.message || ''}
                      onChange={(e) => setForm({ ...form, message: e.target.value || null })}
                      rows={3}
                      placeholder="Optional message for the sales team"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Alert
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