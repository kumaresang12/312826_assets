import { useState, useEffect } from 'react'
import { get_applications, create_application, update_application } from '../api-client'
import DataTable from '../components/DataTable'
import type { ApplicationResponse, ApplicationRequest, ApplicationUpdateRequest, ApplicationListParams } from '../types'
import { APPLICATION_STATUS_OPTIONS, APPLICATION_PURPOSE_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingApplication, setEditingApplication] = useState<ApplicationResponse | null>(null)
  const [filters, setFilters] = useState<ApplicationListParams>({})
  
  const [createForm, setCreateForm] = useState<ApplicationRequest>({
    customer_id: '',
    loan_amount: 100000,
    purpose: 'personal',
    tenure_months: 24,
    monthly_income: 50000,
    employment_type: 'salaried',
    existing_emi: 0
  })
  
  const [editForm, setEditForm] = useState<ApplicationUpdateRequest | null>(null)

  useEffect(() => {
    loadApplications()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadApplications = async () => {
    try {
      setLoading(true)
      const data = await get_applications(filters)
      setApplications(data.applications)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newApplication = await create_application(createForm)
      setApplications([newApplication, ...applications])
      setShowCreateModal(false)
      setCreateForm({
        customer_id: '',
        loan_amount: 100000,
        purpose: 'personal',
        tenure_months: 24,
        monthly_income: 50000,
        employment_type: 'salaried',
        existing_emi: 0
      })
      setToast('Application created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingApplication || !editForm) return
    
    try {
      const updatedApplication = await update_application(editingApplication.id, editForm)
      setApplications(applications.map(app => app.id === updatedApplication.id ? updatedApplication : app))
      setShowEditModal(false)
      setEditingApplication(null)
      setEditForm(null)
      setToast('Application updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (application: ApplicationResponse) => {
    setEditingApplication(application)
    setEditForm({
      loan_amount: application.loan_amount,
      purpose: application.purpose as any,
      tenure_months: application.tenure_months,
      monthly_income: application.monthly_income,
      employment_type: application.employment_type as any,
      employer_name: application.employer_name || undefined,
      work_experience_years: application.work_experience_years || undefined,
      existing_emi: application.existing_emi
    })
    setShowEditModal(true)
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN')
  }

  const columns = [
    { key: 'application_number' as keyof ApplicationResponse, header: 'Application #' },
    { key: 'customer_name' as keyof ApplicationResponse, header: 'Customer' },
    { 
      key: 'loan_amount' as keyof ApplicationResponse, 
      header: 'Loan Amount',
      render: (value: any) => <span className="currency">{formatCurrency(value)}</span>
    },
    { key: 'purpose' as keyof ApplicationResponse, header: 'Purpose' },
    { 
      key: 'status' as keyof ApplicationResponse, 
      header: 'Status',
      render: (value: any) => <span className={`status-badge status-${value}`}>{value.replace('_', ' ')}</span>
    },
    { key: 'assigned_officer_name' as keyof ApplicationResponse, header: 'Officer' },
    { 
      key: 'created_at' as keyof ApplicationResponse, 
      header: 'Created',
      render: (value: any) => formatDate(value)
    },
    {
      key: 'id' as keyof ApplicationResponse,
      header: 'Actions',
      render: (_value: any, row: ApplicationResponse) => (
        <div className="actions">
          <button className="btn btn-outline" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Application
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-control"
            value={filters.status?.[0] || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value ? [e.target.value] : undefined })}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Customer ID</label>
          <input
            type="text"
            className="form-control"
            value={filters.customer_id || ''}
            onChange={(e) => setFilters({ ...filters, customer_id: e.target.value || undefined })}
            placeholder="Search by customer ID"
          />
        </div>
      </div>

      <DataTable 
        data={applications}
        columns={columns}
        loading={loading}
        emptyMessage="No applications found. Create your first application."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Application</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Customer ID *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.customer_id}
                      onChange={(e) => setCreateForm({ ...createForm, customer_id: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Amount *</label>
                    <input
                      type="number"
                      className="form-control"
                      value={createForm.loan_amount}
                      onChange={(e) => setCreateForm({ ...createForm, loan_amount: Number(e.target.value) })}
                      min="50000"
                      max="2500000"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purpose *</label>
                    <select
                      className="form-control"
                      value={createForm.purpose}
                      onChange={(e) => setCreateForm({ ...createForm, purpose: e.target.value as any })}
                      required
                    >
                      {APPLICATION_PURPOSE_OPTIONS.map(purpose => (
                        <option key={purpose} value={purpose}>{purpose.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (Months) *</label>
                    <select
                      className="form-control"
                      value={createForm.tenure_months}
                      onChange={(e) => setCreateForm({ ...createForm, tenure_months: Number(e.target.value) })}
                      required
                    >
                      <option value={12}>12 months</option>
                      <option value={18}>18 months</option>
                      <option value={24}>24 months</option>
                      <option value={36}>36 months</option>
                      <option value={48}>48 months</option>
                      <option value={60}>60 months</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Monthly Income *</label>
                    <input
                      type="number"
                      className="form-control"
                      value={createForm.monthly_income}
                      onChange={(e) => setCreateForm({ ...createForm, monthly_income: Number(e.target.value) })}
                      min="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type *</label>
                    <select
                      className="form-control"
                      value={createForm.employment_type}
                      onChange={(e) => setCreateForm({ ...createForm, employment_type: e.target.value as any })}
                      required
                    >
                      {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employer Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.employer_name || ''}
                      onChange={(e) => setCreateForm({ ...createForm, employer_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Work Experience (Years)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={createForm.work_experience_years || ''}
                      onChange={(e) => setCreateForm({ ...createForm, work_experience_years: e.target.value ? Number(e.target.value) : undefined })}
                      min="0"
                      max="50"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Existing EMI</label>
                    <input
                      type="number"
                      className="form-control"
                      value={createForm.existing_emi}
                      onChange={(e) => setCreateForm({ ...createForm, existing_emi: Number(e.target.value) })}
                      min="0"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Loan Amount</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editForm.loan_amount || ''}
                      onChange={(e) => setEditForm({ ...editForm, loan_amount: e.target.value ? Number(e.target.value) : undefined })}
                      min="50000"
                      max="2500000"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purpose</label>
                    <select
                      className="form-control"
                      value={editForm.purpose || ''}
                      onChange={(e) => setEditForm({ ...editForm, purpose: e.target.value as any })}
                    >
                      <option value="">Select purpose</option>
                      {APPLICATION_PURPOSE_OPTIONS.map(purpose => (
                        <option key={purpose} value={purpose}>{purpose.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (Months)</label>
                    <select
                      className="form-control"
                      value={editForm.tenure_months || ''}
                      onChange={(e) => setEditForm({ ...editForm, tenure_months: e.target.value ? Number(e.target.value) : undefined })}
                    >
                      <option value="">Select tenure</option>
                      <option value={12}>12 months</option>
                      <option value={18}>18 months</option>
                      <option value={24}>24 months</option>
                      <option value={36}>36 months</option>
                      <option value={48}>48 months</option>
                      <option value={60}>60 months</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Monthly Income</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editForm.monthly_income || ''}
                      onChange={(e) => setEditForm({ ...editForm, monthly_income: e.target.value ? Number(e.target.value) : undefined })}
                      min="0"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select
                      className="form-control"
                      value={editForm.employment_type || ''}
                      onChange={(e) => setEditForm({ ...editForm, employment_type: e.target.value as any })}
                    >
                      <option value="">Select employment type</option>
                      {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employer Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.employer_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, employer_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Work Experience (Years)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editForm.work_experience_years || ''}
                      onChange={(e) => setEditForm({ ...editForm, work_experience_years: e.target.value ? Number(e.target.value) : undefined })}
                      min="0"
                      max="50"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Existing EMI</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editForm.existing_emi || ''}
                      onChange={(e) => setEditForm({ ...editForm, existing_emi: e.target.value ? Number(e.target.value) : undefined })}
                      min="0"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Application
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