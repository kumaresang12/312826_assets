import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_applications, create_application, update_application } from '../api-client'
import type { ApplicationResponse, ApplicationRequest, ApplicationListParams } from '../types'
import { LOAN_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null)
  const [formData, setFormData] = useState<ApplicationRequest>({
    loan_type: 'personal',
    loan_amount: 100000,
    tenure_months: 12,
    purpose: '',
    personal_info: {
      first_name: '',
      last_name: '',
      email: '',
      phone: ''
    },
    employment_info: {
      employment_type: 'salaried',
      employer_name: '',
      monthly_income: 0
    },
    financial_info: {
      monthly_expenses: 0,
      existing_loans: 0
    }
  })
  const [filters, setFilters] = useState<ApplicationListParams>({})

  const loadApplications = async (params: ApplicationListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_applications(params)
      setApplications(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApplications(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (field: keyof ApplicationListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingApp) {
        await update_application(editingApp.id, formData)
        setToast('Application updated successfully')
      } else {
        await create_application(formData)
        setToast('Application created successfully')
      }
      setShowCreateModal(false)
      setEditingApp(null)
      loadApplications(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (app: ApplicationResponse) => {
    setEditingApp(app)
    setFormData({
      loan_type: app.loan_type,
      loan_amount: app.loan_amount,
      tenure_months: app.tenure_months,
      purpose: app.purpose,
      personal_info: app.personal_info as any || {},
      employment_info: app.employment_info as any || {},
      financial_info: app.financial_info as any || {}
    })
    setShowCreateModal(true)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN')
  }

  const getStatusBadge = (status: string) => {
    const statusClasses: Record<string, string> = {
      draft: 'status-draft',
      submitted: 'status-submitted',
      approved: 'status-approved',
      rejected: 'status-rejected',
      active: 'status-active',
      closed: 'status-closed'
    }
    return (
      <span className={`status-badge ${statusClasses[status] || 'status-draft'}`}>
        {status.replace('_', ' ')}
      </span>
    )
  }

  const renderCellValue = (value: ApplicationResponse[keyof ApplicationResponse]): React.ReactNode => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'string' || typeof value === 'number') return value
    return JSON.stringify(value)
  }

  const columns: Column<ApplicationResponse>[] = [
    {
      key: 'application_number',
      header: 'Application #',
      render: (value) => <strong>{renderCellValue(value)}</strong>
    },
    {
      key: 'loan_type',
      header: 'Loan Type',
      render: (value) => String(value).replace('_', ' ').toUpperCase()
    },
    {
      key: 'loan_amount',
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions-cell">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingApp(null)
            setFormData({
              loan_type: 'personal',
              loan_amount: 100000,
              tenure_months: 12,
              purpose: '',
              personal_info: { first_name: '', last_name: '', email: '', phone: '' },
              employment_info: { employment_type: 'salaried', employer_name: '', monthly_income: 0 },
              financial_info: { monthly_expenses: 0, existing_loans: 0 }
            })
            setShowCreateModal(true)
          }}
        >
          + New Application
        </button>
      </div>

      <div className="filters-card">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {APPLICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Loan Type</label>
            <select
              className="form-select"
              value={filters.loan_type || ''}
              onChange={(e) => handleFilterChange('loan_type', e.target.value)}
            >
              <option value="">All Types</option>
              {LOAN_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>
                  {type.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <button
              className="btn btn-secondary"
              onClick={() => loadApplications(filters)}
            >
              {loading ? <span className="loading-spinner"></span> : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast" style={{ background: 'var(--red-500)' }}>
          {error}
        </div>
      )}

      <DataTable data={applications} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingApp ? 'Edit Application' : 'New Loan Application'}
              </h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Loan Type *</label>
                    <select
                      className="form-select"
                      value={formData.loan_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, loan_type: e.target.value as any }))}
                      required
                    >
                      {LOAN_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.loan_amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, loan_amount: Number(e.target.value) }))}
                      min="50000"
                      max="5000000"
                      required
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Tenure (Months) *</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.tenure_months}
                      onChange={(e) => setFormData(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                      min="6"
                      max="360"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Monthly Income</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.employment_info?.monthly_income || 0}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        employment_info: { ...prev.employment_info, monthly_income: Number(e.target.value) }
                      }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose *</label>
                  <textarea
                    className="form-textarea"
                    value={formData.purpose}
                    onChange={(e) => setFormData(prev => ({ ...prev, purpose: e.target.value }))}
                    maxLength={500}
                    required
                  />
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.personal_info?.first_name || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        personal_info: { ...prev.personal_info, first_name: e.target.value }
                      }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.personal_info?.last_name || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        personal_info: { ...prev.personal_info, last_name: e.target.value }
                      }))}
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={formData.personal_info?.email || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        personal_info: { ...prev.personal_info, email: e.target.value }
                      }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={formData.personal_info?.phone || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        personal_info: { ...prev.personal_info, phone: e.target.value }
                      }))}
                    />
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingApp ? 'Update Application' : 'Create Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}