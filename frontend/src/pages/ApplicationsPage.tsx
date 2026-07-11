import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_applications, create_application, review_application, get_application_documents, upload_application_document } from '../api-client'
import type { ApplicationResponse, ApplicationRequest, ApplicationListParams, ReviewRequest, DocumentResponse, DocumentRequest } from '../types'
import { APPLICATION_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS, DECISION_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [applications, setApplications] = useState<ApplicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [showDocumentsModal, setShowDocumentsModal] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [selectedApplication, setSelectedApplication] = useState<ApplicationResponse | null>(null)
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: searchParams.get('status') as any || undefined,
    officer_id: searchParams.get('officer_id') || undefined,
    risk_score_min: searchParams.get('risk_score_min') ? Number(searchParams.get('risk_score_min')) : undefined,
    risk_score_max: searchParams.get('risk_score_max') ? Number(searchParams.get('risk_score_max')) : undefined,
    loan_amount_min: searchParams.get('loan_amount_min') ? Number(searchParams.get('loan_amount_min')) : undefined,
    loan_amount_max: searchParams.get('loan_amount_max') ? Number(searchParams.get('loan_amount_max')) : undefined,
    sort_by: 'created_at',
    order: 'desc'
  })

  const [createForm, setCreateForm] = useState<ApplicationRequest>({
    borrower_name: '',
    email: '',
    phone: '',
    annual_income: 0,
    employment_status: 'employed',
    loan_amount: 0,
    loan_purpose: 'debt_consolidation',
    loan_term_months: 36
  })

  const [reviewForm, setReviewForm] = useState<ReviewRequest>({
    decision: 'approve'
  })

  const [uploadForm, setUploadForm] = useState<DocumentRequest>({
    document_type: 'drivers_license',
    file_name: '',
    file_url: ''
  })

  const loadApplications = async () => {
    try {
      setLoading(true)
      const response = await get_applications(filters)
      setApplications(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDocuments = async (applicationId: string) => {
    try {
      const docs = await get_application_documents(applicationId)
      setDocuments(docs)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  useEffect(() => {
    loadApplications()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ApplicationListParams, value: any) => {
    const newFilters = { ...filters, [key]: value === '' ? undefined : value }
    setFilters(newFilters)
    
    const newSearchParams = new URLSearchParams()
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') {
        newSearchParams.set(k, String(v))
      }
    })
    setSearchParams(newSearchParams)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newApplication = await create_application(createForm)
      setApplications(prev => [newApplication, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        borrower_name: '',
        email: '',
        phone: '',
        annual_income: 0,
        employment_status: 'employed',
        loan_amount: 0,
        loan_purpose: 'debt_consolidation',
        loan_term_months: 36
      })
      setToast('Application created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApplication) return
    
    try {
      const updatedApplication = await review_application(selectedApplication.id, reviewForm)
      setApplications(prev => prev.map(app => 
        app.id === updatedApplication.id ? updatedApplication : app
      ))
      setShowReviewModal(false)
      setSelectedApplication(null)
      setToast('Application reviewed successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApplication) return
    
    try {
      await upload_application_document(selectedApplication.id, uploadForm)
      await loadDocuments(selectedApplication.id)
      setShowUploadModal(false)
      setUploadForm({
        document_type: 'drivers_license',
        file_name: '',
        file_url: ''
      })
      setToast('Document uploaded successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleReviewClick = (application: ApplicationResponse) => {
    setSelectedApplication(application)
    setReviewForm({ decision: 'approve' })
    setShowReviewModal(true)
  }

  const handleDocumentsClick = async (application: ApplicationResponse) => {
    setSelectedApplication(application)
    await loadDocuments(application.id)
    setShowDocumentsModal(true)
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '-'
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US')
  }

  const getRiskScoreClass = (score: number | null) => {
    if (!score) return ''
    if (score >= 75) return 'risk-high'
    if (score >= 50) return 'risk-medium'
    return 'risk-low'
  }

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'borrower_name', header: 'Borrower' },
    { 
      key: 'loan_amount', 
      header: 'Amount',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value).replace('_', ' ')}</span>
    },
    {
      key: 'risk_score',
      header: 'Risk Score',
      render: (value) => value ? <span className={`risk-score ${getRiskScoreClass(value as number)}`}>{value}</span> : '-'
    },
    { key: 'officer_name', header: 'Officer', render: (value) => value || '-' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className="btn btn-primary"
            onClick={(e) => { e.stopPropagation(); handleReviewClick(row); }}
          >
            Review
          </button>
          <button 
            className="btn btn-secondary"
            onClick={(e) => { e.stopPropagation(); navigate(`/applications/${row.id}`); }}
          >
            Details
          </button>
          <button 
            className="btn btn-secondary"
            onClick={(e) => { e.stopPropagation(); handleDocumentsClick(row); }}
          >
            Documents
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <p className="page-subtitle">Manage loan applications and review process</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Application
          </button>
        </div>
        
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All</option>
              {APPLICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Risk Score Min</label>
            <input 
              type="number"
              className="input"
              value={filters.risk_score_min || ''}
              onChange={(e) => handleFilterChange('risk_score_min', e.target.value ? Number(e.target.value) : undefined)}
              min="0"
              max="100"
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Risk Score Max</label>
            <input 
              type="number"
              className="input"
              value={filters.risk_score_max || ''}
              onChange={(e) => handleFilterChange('risk_score_max', e.target.value ? Number(e.target.value) : undefined)}
              min="0"
              max="100"
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Amount Min</label>
            <input 
              type="number"
              className="input"
              value={filters.loan_amount_min || ''}
              onChange={(e) => handleFilterChange('loan_amount_min', e.target.value ? Number(e.target.value) : undefined)}
              min="0"
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Amount Max</label>
            <input 
              type="number"
              className="input"
              value={filters.loan_amount_max || ''}
              onChange={(e) => handleFilterChange('loan_amount_max', e.target.value ? Number(e.target.value) : undefined)}
              min="0"
            />
          </div>

          <button className="btn btn-secondary" onClick={() => loadApplications()}>
            Refresh
          </button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading applications...</div>
        ) : (
          <DataTable data={applications} columns={columns} />
        )}
      </div>

      {showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Application</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Borrower Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.borrower_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, borrower_name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Annual Income *</label>
                  <input 
                    type="number"
                    className="form-input"
                    value={createForm.annual_income}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, annual_income: Number(e.target.value) }))}
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Employment Status *</label>
                  <select 
                    className="form-select"
                    value={createForm.employment_status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, employment_status: e.target.value as any }))}
                    required
                  >
                    {EMPLOYMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Employment Years</label>
                  <input 
                    type="number"
                    className="form-input"
                    value={createForm.employment_years || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, employment_years: e.target.value ? Number(e.target.value) : undefined }))}
                    min="0"
                    max="50"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Loan Amount *</label>
                  <input 
                    type="number"
                    className="form-input"
                    value={createForm.loan_amount}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, loan_amount: Number(e.target.value) }))}
                    min="1000"
                    max="1000000"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Loan Purpose *</label>
                  <select 
                    className="form-select"
                    value={createForm.loan_purpose}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, loan_purpose: e.target.value as any }))}
                    required
                  >
                    {LOAN_PURPOSE_OPTIONS.map(purpose => (
                      <option key={purpose} value={purpose}>
                        {purpose.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Loan Term (Months)</label>
                  <select 
                    className="form-select"
                    value={createForm.loan_term_months || 36}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, loan_term_months: Number(e.target.value) }))}
                  >
                    {LOAN_TERM_OPTIONS.map(term => (
                      <option key={term} value={term}>{term} months</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Requested Rate (%)</label>
                  <input 
                    type="number"
                    className="form-input"
                    value={createForm.requested_rate || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, requested_rate: e.target.value ? Number(e.target.value) : undefined }))}
                    min="5"
                    max="35"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {showReviewModal && selectedApplication && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Review Application - {selectedApplication.application_number}</h3>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>×</button>
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Decision *</label>
                  <select 
                    className="form-select"
                    value={reviewForm.decision}
                    onChange={(e) => setReviewForm(prev => ({ ...prev, decision: e.target.value as any }))}
                    required
                  >
                    {DECISION_OPTIONS.map(decision => (
                      <option key={decision} value={decision}>
                        {decision}
                      </option>
                    ))}
                  </select>
                </div>

                {reviewForm.decision === 'approve' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Approved Amount *</label>
                      <input 
                        type="number"
                        className="form-input"
                        value={reviewForm.approved_amount || ''}
                        onChange={(e) => setReviewForm(prev => ({ ...prev, approved_amount: Number(e.target.value) }))}
                        min="0"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Approved Rate (%) *</label>
                      <input 
                        type="number"
                        className="form-input"
                        value={reviewForm.approved_rate || ''}
                        onChange={(e) => setReviewForm(prev => ({ ...prev, approved_rate: Number(e.target.value) }))}
                        min="5"
                        max="35"
                        step="0.01"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Approved Term (Months) *</label>
                      <select 
                        className="form-select"
                        value={reviewForm.approved_term_months || ''}
                        onChange={(e) => setReviewForm(prev => ({ ...prev, approved_term_months: Number(e.target.value) }))}
                        required
                      >
                        <option value="">Select term</option>
                        {LOAN_TERM_OPTIONS.map(term => (
                          <option key={term} value={term}>{term} months</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label className="form-label">Review Notes</label>
                  <textarea 
                    className="form-textarea"
                    value={reviewForm.review_notes || ''}
                    onChange={(e) => setReviewForm(prev => ({ ...prev, review_notes: e.target.value }))}
                    maxLength={1000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDocumentsModal && selectedApplication && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Documents - {selectedApplication.application_number}</h3>
              <button className="modal-close" onClick={() => setShowDocumentsModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '16px' }}>
                <button 
                  className="btn btn-primary"
                  onClick={() => setShowUploadModal(true)}
                >
                  Upload Document
                </button>
              </div>
              
              {documents.length === 0 ? (
                <div className="empty-state">No documents uploaded</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>File Name</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map(doc => (
                      <tr key={doc.id}>
                        <td>{doc.document_type.replace('_', ' ')}</td>
                        <td>{doc.file_name}</td>
                        <td>
                          <span className={`status-pill status-${doc.status}`}>
                            {doc.status}
                          </span>
                        </td>
                        <td>{formatDate(doc.created_at)}</td>
                        <td>
                          <a 
                            href={doc.file_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="btn btn-secondary"
                          >
                            Download
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocumentsModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showUploadModal && selectedApplication && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Document Type *</label>
                  <select 
                    className="form-select"
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">File Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={uploadForm.file_name}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">File URL *</label>
                  <input 
                    type="url"
                    className="form-input"
                    value={uploadForm.file_url}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_url: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-error">
          {toast}
        </div>
      )}
    </div>
  )
}