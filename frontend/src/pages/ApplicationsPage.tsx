import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_loan_applications, create_loan_application, update_loan_application, submit_loan_application, approve_loan_application, get_customers } from '../api-client'
import DataTable from '../components/DataTable'
import type { LoanApplicationResponse, LoanApplicationRequest, ApplicationListParams, ApplicationStatus, LoanType, CustomerResponse, ApprovalRequest } from '../types'
import { APPLICATION_STATUS_OPTIONS, LOAN_TYPE_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 })
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [editingApplication, setEditingApplication] = useState<LoanApplicationResponse | null>(null)
  const [approvingApplication, setApprovingApplication] = useState<LoanApplicationResponse | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [submitting, setSubmitting] = useState<string | null>(null)
  const [approving, setApproving] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    loan_type: searchParams.getAll('loan_type') as LoanType[] || [],
    customer_id: searchParams.get('customer_id') || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })

  const [createForm, setCreateForm] = useState<LoanApplicationRequest>({
    customer_id: '',
    loan_type: 'personal',
    requested_amount: 0,
    tenure_months: 12,
    purpose: '',
    monthly_income: undefined,
    existing_loans: undefined,
    collateral_value: undefined,
    guarantor_name: '',
    guarantor_phone: ''
  })

  const [editForm, setEditForm] = useState<LoanApplicationRequest>({
    customer_id: '',
    loan_type: 'personal',
    requested_amount: 0,
    tenure_months: 12,
    purpose: '',
    monthly_income: undefined,
    existing_loans: undefined,
    collateral_value: undefined,
    guarantor_name: '',
    guarantor_phone: ''
  })

  const [approvalForm, setApprovalForm] = useState<ApprovalRequest>({
    approved_amount: 0,
    interest_rate: 0,
    tenure_months: 12,
    comments: ''
  })

  useEffect(() => {
    loadApplications(filters)
    loadCustomers()
  }, [filters])

  const loadApplications = async (params: ApplicationListParams) => {
    setLoading(true)
    try {
      const response = await get_loan_applications(params)
      setApplications(response.data)
      setPagination(response.pagination)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 1000 })
      setCustomers(response.data)
    } catch (e) {
      console.error('Failed to load customers:', e)
    }
  }

  const handleFilterChange = (key: keyof ApplicationListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    
    const params = new URLSearchParams()
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        if (Array.isArray(v)) {
          v.forEach(item => params.append(k, String(item)))
        } else {
          params.set(k, String(v))
        }
      }
    })
    setSearchParams(params)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const newApplication = await create_loan_application(createForm)
      setApplications([newApplication, ...applications])
      setShowCreateModal(false)
      setCreateForm({
        customer_id: '',
        loan_type: 'personal',
        requested_amount: 0,
        tenure_months: 12,
        purpose: '',
        monthly_income: undefined,
        existing_loans: undefined,
        collateral_value: undefined,
        guarantor_name: '',
        guarantor_phone: ''
      })
      setToast('Application created successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingApplication) return
    
    setUpdating(true)
    try {
      const updatedApplication = await update_loan_application(editingApplication.id, editForm)
      setApplications(applications.map(a => a.id === updatedApplication.id ? updatedApplication : a))
      setShowEditModal(false)
      setEditingApplication(null)
      setToast('Application updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleSubmit = async (applicationId: string) => {
    setSubmitting(applicationId)
    try {
      const updatedApplication = await submit_loan_application(applicationId)
      setApplications(applications.map(a => a.id === updatedApplication.id ? updatedApplication : a))
      setToast('Application submitted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmitting(null)
    }
  }

  const handleApproval = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!approvingApplication) return
    
    setApproving(true)
    try {
      const updatedApplication = await approve_loan_application(approvingApplication.id, approvalForm)
      setApplications(applications.map(a => a.id === updatedApplication.id ? updatedApplication : a))
      setShowApprovalModal(false)
      setApprovingApplication(null)
      setToast('Application approved successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setApproving(false)
    }
  }

  const openEditModal = (application: LoanApplicationResponse) => {
    setEditingApplication(application)
    setEditForm({
      customer_id: application.customer_id,
      loan_type: application.loan_type,
      requested_amount: application.requested_amount,
      tenure_months: application.tenure_months,
      purpose: application.purpose,
      monthly_income: application.monthly_income,
      existing_loans: application.existing_loans,
      collateral_value: application.collateral_value,
      guarantor_name: application.guarantor_name || '',
      guarantor_phone: application.guarantor_phone || ''
    })
    setShowEditModal(true)
  }

  const openApprovalModal = (application: LoanApplicationResponse) => {
    setApprovingApplication(application)
    setApprovalForm({
      approved_amount: application.requested_amount,
      interest_rate: 12,
      tenure_months: application.tenure_months,
      comments: ''
    })
    setShowApprovalModal(true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB')
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const getBadgeClass = (status: string) => {
    const statusMap: Record<string, string> = {
      draft: 'badge-draft',
      submitted: 'badge-submitted',
      under_review: 'badge-under_review',
      approved: 'badge-approved',
      rejected: 'badge-rejected',
      disbursed: 'badge-disbursed'
    }
    return `badge ${statusMap[status] || 'badge-pending'}`
  }

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId)
    return customer ? `${customer.first_name} ${customer.last_name}` : 'Unknown'
  }

  const columns = [
    {
      key: 'application_number' as keyof LoanApplicationResponse,
      header: 'Application #',
    },
    {
      key: 'customer_name' as keyof LoanApplicationResponse,
      header: 'Customer',
    },
    {
      key: 'loan_type' as keyof LoanApplicationResponse,
      header: 'Type',
      render: (value: any) => value.replace('_', ' ')
    },
    {
      key: 'requested_amount' as keyof LoanApplicationResponse,
      header: 'Amount',
      render: (value: any) => formatCurrency(value)
    },
    {
      key: 'status' as keyof LoanApplicationResponse,
      header: 'Status',
      render: (value: any) => <span className={getBadgeClass(value)}>{value.replace('_', ' ')}</span>
    },
    {
      key: 'risk_score' as keyof LoanApplicationResponse,
      header: 'Risk Score',
      render: (value: any) => value || '-'
    },
    {
      key: 'created_at' as keyof LoanApplicationResponse,
      header: 'Created',
      render: (value: any) => formatDate(value)
    },
    {
      key: 'id' as keyof LoanApplicationResponse,
      header: 'Actions',
      render: (_: any, row: LoanApplicationResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          {row.status === 'draft' && (
            <button 
              className="btn btn-sm btn-primary" 
              onClick={() => handleSubmit(row.id)}
              disabled={submitting === row.id}
            >
              {submitting === row.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
          {row.status === 'under_review' && (
            <button className="btn btn-sm btn-success" onClick={() => openApprovalModal(row)}>
              Approve
            </button>
          )}
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/applications/${row.id}`)}>
            View Details
          </button>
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

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search applications..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
            >
              <option value="">All</option>
              {APPLICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Loan Type</label>
            <select
              className="select"
              multiple
              value={filters.loan_type || []}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value as LoanType)
                handleFilterChange('loan_type', values)
              }}
            >
              {LOAN_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Customer</label>
            <select
              className="select"
              value={filters.customer_id || ''}
              onChange={(e) => handleFilterChange('customer_id', e.target.value || undefined)}
            >
              <option value="">All Customers</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.first_name} {customer.last_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={applications}
          columns={columns}
          loading={loading}
          emptyMessage="No applications found"
        />

        {pagination.total_pages > 1 && (
          <div className="pagination">
            <button
              className="page-btn"
              disabled={pagination.page === 1}
              onClick={() => handleFilterChange('page', pagination.page - 1)}
            >
              Previous
            </button>
            <span className="page-btn active">
              Page {pagination.page} of {pagination.total_pages}
            </span>
            <button
              className="page-btn"
              disabled={pagination.page === pagination.total_pages}
              onClick={() => handleFilterChange('page', pagination.page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">New Loan Application</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-input"
                    required
                    value={createForm.customer_id}
                    onChange={(e) => setCreateForm({...createForm, customer_id: e.target.value})}
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.first_name} {customer.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Loan Type *</label>
                    <select
                      className="form-input"
                      required
                      value={createForm.loan_type}
                      onChange={(e) => setCreateForm({...createForm, loan_type: e.target.value as LoanType})}
                    >
                      {LOAN_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Requested Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      value={createForm.requested_amount}
                      onChange={(e) => setCreateForm({...createForm, requested_amount: Number(e.target.value)})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (Months) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="1"
                    max="360"
                    value={createForm.tenure_months}
                    onChange={(e) => setCreateForm({...createForm, tenure_months: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose *</label>
                  <textarea
                    className="textarea"
                    required
                    value={createForm.purpose}
                    onChange={(e) => setCreateForm({...createForm, purpose: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApprovalModal && approvingApplication && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Approve Application</h2>
              <button className="modal-close" onClick={() => setShowApprovalModal(false)}>×</button>
            </div>
            <form onSubmit={handleApproval}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Approved Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      value={approvalForm.approved_amount}
                      onChange={(e) => setApprovalForm({...approvalForm, approved_amount: Number(e.target.value)})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interest Rate (%) *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      max="50"
                      step="0.1"
                      value={approvalForm.interest_rate}
                      onChange={(e) => setApprovalForm({...approvalForm, interest_rate: Number(e.target.value)})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (Months) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="1"
                    max="360"
                    value={approvalForm.tenure_months}
                    onChange={(e) => setApprovalForm({...approvalForm, tenure_months: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Comments</label>
                  <textarea
                    className="textarea"
                    value={approvalForm.comments}
                    onChange={(e) => setApprovalForm({...approvalForm, comments: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApprovalModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={approving}>
                  {approving ? 'Approving...' : 'Approve Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  )
}