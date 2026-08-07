import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { Lead, LeadCreate, LeadUpdate, LeadListParams, LeadStatus, CompanySize } from '../types'
import { LEAD_STATUS_OPTIONS, COMPANY_SIZE_OPTIONS } from '../types'
import { get_leads, create_lead, update_lead, delete_lead } from '../api-client'

const TERRITORY_OPTIONS = ['US-CA', 'US-NY', 'UK']

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  const [filters, setFilters] = useState<LeadListParams>({})
  const [form, setForm] = useState<LeadCreate>({
    email: '',
    first_name: '',
    last_name: '',
    company: '',
    job_title: null,
    company_size: null,
    industry: null,
    phone: null,
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    consent_gdpr: false,
    consent_ccpa: false,
    consent_casl: false
  })

  const loadData = async (params: LeadListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_leads(params)
      setLeads(response.leads)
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
      const newLead = await create_lead(form)
      setLeads([...leads, newLead])
      setShowCreateModal(false)
      setForm({
        email: '',
        first_name: '',
        last_name: '',
        company: '',
        job_title: null,
        company_size: null,
        industry: null,
        phone: null,
        utm_source: null,
        utm_medium: null,
        utm_campaign: null,
        consent_gdpr: false,
        consent_ccpa: false,
        consent_casl: false
      })
      setToast('Lead created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingLead) return
    try {
      const updatedLead = await update_lead(editingLead.id, form as LeadUpdate)
      setLeads(leads.map(l => l.id === editingLead.id ? updatedLead : l))
      setEditingLead(null)
      setToast('Lead updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) return
    try {
      await delete_lead(id)
      setLeads(leads.filter(l => l.id !== id))
      setToast('Lead deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (lead: Lead, newStatus: LeadStatus) => {
    try {
      const updatedLead = await update_lead(lead.id, { lead_status: newStatus })
      setLeads(leads.map(l => l.id === lead.id ? updatedLead : l))
      setToast('Lead status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead)
    setForm({
      email: lead.email,
      first_name: lead.first_name,
      last_name: lead.last_name,
      company: lead.company,
      job_title: lead.job_title,
      company_size: lead.company_size,
      industry: lead.industry,
      phone: lead.phone,
      utm_source: lead.utm_source,
      utm_medium: lead.utm_medium,
      utm_campaign: lead.utm_campaign,
      consent_gdpr: lead.consent_gdpr,
      consent_ccpa: lead.consent_ccpa,
      consent_casl: lead.consent_casl
    })
  }

  const getScoreBadgeClass = (score: number) => {
    if (score >= 100) return 'badge-green'
    if (score >= 75) return 'badge-purple'
    if (score >= 50) return 'badge-orange'
    return 'badge-gray'
  }

  const getStatusBadgeClass = (status: LeadStatus) => {
    switch (status) {
      case 'inquiry': return 'badge-gray'
      case 'marketing_engaged': return 'badge-blue'
      case 'mql': return 'badge-orange'
      case 'sal': return 'badge-purple'
      case 'sql': return 'badge-green'
      case 'sales_engaged': return 'badge-green'
      default: return 'badge-gray'
    }
  }

  const columns: Column<Lead>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company' },
    {
      key: 'lead_score',
      header: 'Score',
      render: (value) => (
        <span className={`badge ${getScoreBadgeClass(value as number)}`}>
          {value}
        </span>
      )
    },
    {
      key: 'lead_status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`badge ${getStatusBadgeClass(value as LeadStatus)}`}
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as LeadStatus)}
          style={{ border: 'none', background: 'transparent' }}
        >
          {LEAD_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'territory', header: 'Territory' },
    {
      key: 'last_engagement_date',
      header: 'Last Engagement',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '-'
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
        <h1 className="page-title">Leads</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Lead
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as LeadStatus || undefined })}
          >
            <option value="">All Statuses</option>
            {LEAD_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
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
        <div className="form-group">
          <label className="form-label">Min Score</label>
          <input
            type="number"
            className="form-input"
            value={filters.score_min || ''}
            onChange={(e) => setFilters({ ...filters, score_min: Number(e.target.value) || undefined })}
            placeholder="0"
          />
        </div>
        <div className="form-group">
          <label className="form-label">Max Score</label>
          <input
            type="number"
            className="form-input"
            value={filters.score_max || ''}
            onChange={(e) => setFilters({ ...filters, score_max: Number(e.target.value) || undefined })}
            placeholder="100"
          />
        </div>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          🔄 Refresh
        </button>
      </div>

      <DataTable
        data={leads}
        columns={columns}
        loading={loading}
        emptyMessage="No leads found"
      />

      {(showCreateModal || editingLead) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingLead ? 'Edit Lead' : 'Create Lead'}
              </h2>
              <button
                className="icon-btn"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingLead(null)
                }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={editingLead ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Job Title</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.job_title || ''}
                      onChange={(e) => setForm({ ...form, job_title: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company Size</label>
                    <select
                      className="form-select"
                      value={form.company_size || ''}
                      onChange={(e) => setForm({ ...form, company_size: e.target.value as CompanySize || null })}
                    >
                      <option value="">Select Size</option>
                      {COMPANY_SIZE_OPTIONS.map(size => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Industry</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.industry || ''}
                      onChange={(e) => setForm({ ...form, industry: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone || ''}
                      onChange={(e) => setForm({ ...form, phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <div className="checkbox-group">
                      <input
                        type="checkbox"
                        className="form-checkbox"
                        checked={form.consent_gdpr}
                        onChange={(e) => setForm({ ...form, consent_gdpr: e.target.checked })}
                      />
                      <label className="form-label">GDPR Consent</label>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="checkbox-group">
                      <input
                        type="checkbox"
                        className="form-checkbox"
                        checked={form.consent_ccpa}
                        onChange={(e) => setForm({ ...form, consent_ccpa: e.target.checked })}
                      />
                      <label className="form-label">CCPA Consent</label>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="checkbox-group">
                      <input
                        type="checkbox"
                        className="form-checkbox"
                        checked={form.consent_casl}
                        onChange={(e) => setForm({ ...form, consent_casl: e.target.checked })}
                      />
                      <label className="form-label">CASL Consent</label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingLead(null)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingLead ? 'Update' : 'Create'}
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