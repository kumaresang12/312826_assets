import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_loan_applications, create_loan_application, update_loan_application, approve_loan_application, reject_loan_application, get_customers } from '../api-client'
import type { LoanApplicationResponse, CreateLoanApplicationRequest, UpdateLoanApplicationRequest, LoanApplicationListParams, CustomerResponse, LoanApplicationStatus, LoanType, EmploymentType } from '../types'
import { LOAN_APPLICATION_STATUS_OPTIONS, LOAN_TYPE_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'

export default function LoanApplicationsPage() {
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [editingApplication, setEditingApplication] = useState<LoanApplicationResponse | null>(null)
  const [selectedApplication, setSelectedApplication] = useState<LoanApplicationResponse | null>(null)
  const [filters, setFilters] = useState<LoanApplicationListParams>({})
  const [form, setForm] = useState<CreateLoanApplicationRequest>({
    customer_id: '',
    loan_type: 'personal',
    requested_amount: 0,
    tenure_months: 12,
    purpose: ''
  })
  const [approveForm, setApproveForm] = useState({
    approved_amount: 0,
    interest_rate: 0,
    tenure_months: 0,
    remarks: ''
  })
  const [rejectForm, setRejectForm] = useState({
    rejection_reason: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: LoanApplicationListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_loan_applications(params)
      setApplications(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 100 })
      setCustomers(response.items)
    } catch (err) {
      console.error('Failed to load customers:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadCustomers()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingApplication) {
        const updated = await update_loan_application(editingApplication.id, form as UpdateLoanApplicationRequest)
        setApplications(applications.map(a => a.id === updated.id ? updated : a))
        setToast('Application updated successfully')
      } else {
        const created = await create_loan_application(form)
        setApplications([...applications, created])
        setToast('Application created successfully')
      }
      setShowModal(false)
      setEditingApplication(null)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApplication) return
    try {
      const updated = await approve_loan_application(selectedApplication.id, approveForm)
      setApplications(applications.map(a => a.id === updated.id ? updated : a))
      setShowApproveModal(false)
      setSelectedApplication(null)
      setToast('Application approved successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApplication) return
    try {
      const updated = await reject_loan_application(selectedApplication.id, rejectForm)
      setApplications(applications.map(a => a.id === updated.id ? updated : a))
      setShowRejectModal(false)
      setSelectedApplication(null)
      setToast('Application rejected')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      customer_id: '',
      loan_type: 'personal',
      requested_amount: 0,
      tenure_months: 12,
      purpose: ''
    })
  }

  const openCreateModal = () => {
    setEditingApplication(null)
    resetForm()
    setShowModal(true)
  }

  const openEditModal = (application: LoanApplicationResponse) => {
    if (application.status !== 'draft') {
      setToast('Only draft applications can be edited')
      return
    }
    setEditingApplication(application)
    setForm({
      customer_id: application.customer_id,
      loan_type: application.loan_type,
      requested_amount: application.requested_amount,
      tenure_months: application.tenure_months,
      purpose: application.purpose,
      employment_type: application.employment_type,
      monthly_income: application.monthly_income
    })
    setShowModal(true)
  }

  const openApproveModal = (application: LoanApplicationResponse) => {
    if (application.status !== 'under_review') {
      setToast('Only applications under review can be approved')
      return
    }
    setSelectedApplication(application)
    setApproveForm({
      approved_amount: application.requested_amount,
      interest_rate: 12,
      tenure_months: application.tenure_months,
      remarks: ''
    })
    setShowApproveModal(true)
  }

  const openRejectModal = (application: LoanApplicationResponse) => {
    if (!['submitted', 'under_review'].includes(application.status)) {
      setToast('Only submitted or under review applications can be rejected')
      return
    }
    setSelectedApplication(application)
    setRejectForm({ rejection_reason: '' })
    setShowRejectModal(true)
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN')
  }

  const columns: Column<LoanApplicationResponse>[] = [
    { 
      key: 'application_number', 
      header: 'Application #',
      render: (value) => <span className="application-number">{value}</span>
    },
    { key: 'customer_name', header: 'Customer' },
    {
      key: 'loan_type',
      header: 'Loan Type',
      render: (value) => String(value).toUpperCase()
    },
    {
      key: 'requested_amount',
      header: 'Requested Amount',
      render: (value) => formatCurrency(Number(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(row)}>
            Edit
          </button>
          {row.status === 'under_review' && (
            <button className="btn btn-primary btn-sm" onClick={() => openApproveModal(row)}>
              Approve
            </button>
          )}
          {['submitted', 'under_review'].includes(row.status) && (
            <button className="btn btn-secondary btn-sm" onClick={() => openRejectModal(row)}>
              Reject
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
        <p className="page-subtitle">Manage loan application workflow and approvals</p>
      </div>

      <div className="card">
        <div className="filters">
          <select
            className="select"
            value={filters.customer_id || ''}
            onChange={(e) => setFilters({ ...filters, customer_id: e.target.value || undefined })}
          >
            <option value="">All Customers</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.first_name} {customer.last_name}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as LoanApplicationStatus | undefined })}
          >
            <option value="">All Status</option>
            {LOAN_APPLICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.loan_type || ''}
            onChange={(e) => setFilters({ ...filters, loan_type: (e.target.value || undefined) as LoanType | undefined })}
          >
            <option value="">All Types</option>
            {LOAN_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.toUpperCase()}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + New Application
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading applications...</div>
        ) : error ? (
          <div className="empty-state">
            <p>Error: {error}</p>
          </div>
        ) : (
          <DataTable data={applications} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingApplication ? 'Edit Application' : 'New Application'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select
                  className="form-select"
                  value={form.customer_id}
                  onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                  required
                  disabled={!!editingApplication}
                >
                  <option value="">Select Customer</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.first_name} {customer.last_name} - {customer.email}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Loan Type *</label>
                <select
                  className="form-select"
                  value={form.loan_type}
                  onChange={(e) => setForm({ ...form, loan_type: e.target.value as LoanType })}
                  required
                >
                  {LOAN_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Requested Amount *</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.requested_amount}
                  onChange={(e) => setForm({ ...form, requested_amount: Number(e.target.value) })}
                  required
                  min="1000"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tenure (months) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.tenure_months}
                  onChange={(e) => setForm({ ...form, tenure_months: Number(e.target.value) })}
                  required
                  min="6"
                  max="360"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select
                  className="form-select"
                  value={form.employment_type || ''}
                  onChange={(e) => setForm({ ...form, employment_type: (e.target.value || undefined) as EmploymentType | undefined })}
                >
                  <option value="">Select Employment Type</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ').toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Income</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.monthly_income || ''}
                  onChange={(e) => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : undefined })}
                  min="0"
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingApplication ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApproveModal && selectedApplication && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Application</h2>
              <p>Application: {selectedApplication.application_number}</p>
            </div>
            <form onSubmit={handleApprove}>
              <div className="form-group">
                <label className="form-label">Approved Amount *</label>
                <input
                  type="number"
                  className="form-input"
                  value={approveForm.approved_amount}
                  onChange={(e) => setApproveForm({ ...approveForm, approved_amount: Number(e.target.value) })}
                  required
                  min="1"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Interest Rate (%) *</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  value={approveForm.interest_rate}
                  onChange={(e) => setApproveForm({ ...approveForm, interest_rate: Number(e.target.value) })}
                  required
                  min="0"
                  max="100"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tenure (months) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={approveForm.tenure_months}
                  onChange={(e) => setApproveForm({ ...approveForm, tenure_months: Number(e.target.value) })}
                  required
                  min="1"
                  max="360"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea
                  className="form-textarea"
                  value={approveForm.remarks}
                  onChange={(e) => setApproveForm({ ...approveForm, remarks: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Approve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && selectedApplication && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Application</h2>
              <p>Application: {selectedApplication.application_number}</p>
            </div>
            <form onSubmit={handleReject}>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea
                  className="form-textarea"
                  value={rejectForm.rejection_reason}
                  onChange={(e) => setRejectForm({ ...rejectForm, rejection_reason: e.target.value })}
                  required
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          <p>{toast}</p>
        </div>
      )}
    </div>
  )
}