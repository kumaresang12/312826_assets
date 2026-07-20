import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_applications, create_application, update_application, submit_application } from '../api-client'
import type { ApplicationResponse, ApplicationRequest, ApplicationListParams } from '../types'
import { APPLICATION_STATUS_OPTIONS, LOAN_TYPE_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types'

function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null)
  const [submitting, setSubmitting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: [],
    loan_type: '',
    search: '',
    page: 1,
    page_size: 20
  })

  const [form, setForm] = useState<ApplicationRequest>({
    loan_type: 'personal',
    loan_amount: 10000,
    loan_term: 36,
    purpose: '',
    applicant: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      ssn: '',
      date_of_birth: '',
      annual_income: 50000,
      employment_status: 'employed',
      employer_name: '',
      job_title: '',
      address: {
        street: '',
        city: '',
        state: '',
        zip_code: ''
      }
    },
    vehicle: null
  })

  const loadApplications = async (filterParams = filters) => {
    setLoading(true)
    try {
      const cleanFilters = { ...filterParams }
      if (cleanFilters.status?.length === 0) delete cleanFilters.status
      if (!cleanFilters.loan_type) delete cleanFilters.loan_type
      if (!cleanFilters.search) delete cleanFilters.search
      
      const response = await get_applications(cleanFilters)
      setApplications(response.applications)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApplications()
  }, [])

  useEffect(() => {
    loadApplications(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ApplicationListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    setFilters(prev => {
      const newStatuses = prev.status || []
      if (checked) {
        return { ...prev, status: [...newStatuses, status], page: 1 }
      } else {
        return { ...prev, status: newStatuses.filter(s => s !== status), page: 1 }
      }
    })
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newApp = await create_application(form)
      setApplications(prev => [newApp, ...prev])
      setShowCreateModal(false)
      setToast('Application created successfully')
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingApp) return
    try {
      const updatedApp = await update_application(editingApp.id, form)
      setApplications(prev => prev.map(app => 
        app.id === updatedApp.id ? updatedApp : app
      ))
      setShowEditModal(false)
      setEditingApp(null)
      setToast('Application updated successfully')
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleSubmit = async (id: string) => {
    if (!window.confirm('Submit this application for review? This action cannot be undone.')) return
    
    setSubmitting(id)
    try {
      const updatedApp = await submit_application(id)
      setApplications(prev => prev.map(app => 
        app.id === updatedApp.id ? updatedApp : app
      ))
      setToast('Application submitted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(null)
    }
  }

  const openEditModal = (app: ApplicationResponse) => {
    setEditingApp(app)
    setForm({
      loan_type: app.loan_type,
      loan_amount: app.loan_amount,
      loan_term: app.loan_term,
      purpose: app.purpose || '',
      applicant: app.applicant,
      vehicle: app.vehicle
    })
    setShowEditModal(true)
  }

  const resetForm = () => {
    setForm({
      loan_type: 'personal',
      loan_amount: 10000,
      loan_term: 36,
      purpose: '',
      applicant: {
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        ssn: '',
        date_of_birth: '',
        annual_income: 50000,
        employment_status: 'employed',
        employer_name: '',
        job_title: '',
        address: {
          street: '',
          city: '',
          state: '',
          zip_code: ''
        }
      },
      vehicle: null
    })
  }

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { 
      key: 'applicant', 
      header: 'Applicant',
      render: (_, row) => `${row.applicant.first_name} ${row.applicant.last_name}`
    },
    { key: 'loan_type', header: 'Loan Type' },
    { 
      key: 'loan_amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    { key: 'loan_term', header: 'Term (months)' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'interest_rate',
      header: 'Interest Rate',
      render: (value) => value ? `${Number(value).toFixed(2)}%` : '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="icon-btn" 
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          {row.status === 'draft' && (
            <button
              className="btn btn-primary"
              onClick={() => handleSubmit(row.id)}
              disabled={submitting === row.id}
            >
              {submitting === row.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Application
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {APPLICATION_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input
                  type="checkbox"
                  checked={filters.status?.includes(status) || false}
                  onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                />
                {status}
              </label>
            ))}
          </div>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Loan Type</label>
          <select
            className="form-select"
            value={filters.loan_type || ''}
            onChange={(e) => handleFilterChange('loan_type', e.target.value)}
          >
            <option value="">All Types</option>
            {LOAN_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search applications..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>

        <button className="btn btn-secondary" onClick={() => loadApplications()}>
          🔄 Refresh
        </button>
      </div>

      <div className="card">
        <DataTable
          data={applications}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No applications found"
        />
      </div>

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {showCreateModal ? 'Create New Application' : 'Edit Application'}
              </h2>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setShowEditModal(false)
                  setEditingApp(null)
                  resetForm()
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreate : handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Loan Type</label>
                    <select
                      className="form-select"
                      value={form.loan_type}
                      onChange={(e) => setForm({...form, loan_type: e.target.value as any})}
                      required
                    >
                      {LOAN_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Loan Amount</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1000"
                      max="150000"
                      value={form.loan_amount}
                      onChange={(e) => setForm({...form, loan_amount: Number(e.target.value)})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Loan Term (months)</label>
                    <input
                      type="number"
                      className="form-input"
                      min="12"
                      max="84"
                      value={form.loan_term}
                      onChange={(e) => setForm({...form, loan_term: Number(e.target.value)})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Purpose</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={200}
                      value={form.purpose}
                      onChange={(e) => setForm({...form, purpose: e.target.value})}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={50}
                      value={form.applicant.first_name}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, first_name: e.target.value}})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={50}
                      value={form.applicant.last_name}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, last_name: e.target.value}})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      maxLength={100}
                      value={form.applicant.email}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, email: e.target.value}})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      maxLength={20}
                      value={form.applicant.phone}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, phone: e.target.value}})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">SSN</label>
                    <input
                      type="text"
                      className="form-input"
                      pattern="\d{3}-\d{2}-\d{4}"
                      placeholder="123-45-6789"
                      value={form.applicant.ssn}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, ssn: e.target.value}})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.applicant.date_of_birth}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, date_of_birth: e.target.value}})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Annual Income</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      value={form.applicant.annual_income}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, annual_income: Number(e.target.value)}})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label required">Employment Status</label>
                    <select
                      className="form-select"
                      value={form.applicant.employment_status}
                      onChange={(e) => setForm({...form, applicant: {...form.applicant, employment_status: e.target.value as any}})}
                      required
                    >
                      {EMPLOYMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>

                  {form.applicant.address && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Street Address</label>
                        <input
                          type="text"
                          className="form-input"
                          maxLength={200}
                          value={form.applicant.address.street}
                          onChange={(e) => setForm({...form, applicant: {...form.applicant, address: {...form.applicant.address!, street: e.target.value}}})}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">City</label>
                        <input
                          type="text"
                          className="form-input"
                          maxLength={100}
                          value={form.applicant.address.city}
                          onChange={(e) => setForm({...form, applicant: {...form.applicant, address: {...form.applicant.address!, city: e.target.value}}})}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">State</label>
                        <input
                          type="text"
                          className="form-input"
                          maxLength={2}
                          value={form.applicant.address.state}
                          onChange={(e) => setForm({...form, applicant: {...form.applicant, address: {...form.applicant.address!, state: e.target.value}}})}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">ZIP Code</label>
                        <input
                          type="text"
                          className="form-input"
                          pattern="\d{5}(-\d{4})?"
                          value={form.applicant.address.zip_code}
                          onChange={(e) => setForm({...form, applicant: {...form.applicant, address: {...form.applicant.address!, zip_code: e.target.value}}})}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false)
                    setShowEditModal(false)
                    setEditingApp(null)
                    resetForm()
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {showCreateModal ? 'Create Application' : 'Update Application'}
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

export default ApplicationsPage