import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { pull_credit_report, get_credit_report } from '../api-client'
import type { CreditReportResponse, CreditPullRequest } from '../types'
import { INQUIRY_TYPE_OPTIONS, PAYMENT_HISTORY_OPTIONS } from '../types'

function CreditReportsPage() {
  const [reports, setReports] = useState<CreditReportResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPullModal, setShowPullModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedReport, setSelectedReport] = useState<CreditReportResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    credit_score_min: 300,
    credit_score_max: 850,
    payment_history: '',
    search: ''
  })

  const [pullForm, setPullForm] = useState<CreditPullRequest>({
    applicant_id: '',
    inquiry_type: 'soft',
    permissible_purpose: 'credit_application'
  })

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handlePullReport = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newReport = await pull_credit_report(pullForm)
      setReports(prev => [newReport, ...prev])
      setShowPullModal(false)
      setToast('Credit report pulled successfully')
      setPullForm({
        applicant_id: '',
        inquiry_type: 'soft',
        permissible_purpose: 'credit_application'
      })
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleViewReport = async (applicantId: string) => {
    try {
      const report = await get_credit_report(applicantId)
      setSelectedReport(report)
      setShowViewModal(true)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getCreditScoreColor = (score: number) => {
    if (score >= 750) return 'excellent'
    if (score >= 650) return 'good'
    if (score >= 600) return 'fair'
    return 'poor'
  }

  const columns: Column<CreditReportResponse>[] = [
    { 
      key: 'applicant_id', 
      header: 'Applicant ID',
      render: (value) => String(value).substring(0, 8) + '...'
    },
    {
      key: 'credit_score',
      header: 'Credit Score',
      render: (value) => (
        <span className={`credit-score ${getCreditScoreColor(Number(value))}`}>
          {value}
        </span>
      )
    },
    {
      key: 'debt_to_income',
      header: 'Debt-to-Income',
      render: (value) => `${(Number(value) * 100).toFixed(1)}%`
    },
    {
      key: 'payment_history',
      header: 'Payment History',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'recent_delinquencies', header: 'Recent Delinquencies' },
    {
      key: 'created_at',
      header: 'Pulled On',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'applicant_id',
      header: 'Actions',
      render: (value) => (
        <div className="actions">
          <button 
            className="btn btn-secondary"
            onClick={() => handleViewReport(String(value))}
          >
            View Details
          </button>
        </div>
      )
    }
  ]

  const filteredReports = reports.filter(report => {
    if (report.credit_score < filters.credit_score_min || report.credit_score > filters.credit_score_max) {
      return false
    }
    if (filters.payment_history && report.payment_history !== filters.payment_history) {
      return false
    }
    if (filters.search && !report.applicant_id.toLowerCase().includes(filters.search.toLowerCase())) {
      return false
    }
    return true
  })

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Credit Reports</h1>
        <button className="btn btn-primary" onClick={() => setShowPullModal(true)}>
          + Pull New Report
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Credit Score Range</label>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="range"
              min="300"
              max="850"
              value={filters.credit_score_min}
              onChange={(e) => setFilters(prev => ({ ...prev, credit_score_min: Number(e.target.value) }))}
            />
            <span>{filters.credit_score_min}</span>
            <span>to</span>
            <input
              type="range"
              min="300"
              max="850"
              value={filters.credit_score_max}
              onChange={(e) => setFilters(prev => ({ ...prev, credit_score_max: Number(e.target.value) }))}
            />
            <span>{filters.credit_score_max}</span>
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Payment History</label>
          <select
            className="form-select"
            value={filters.payment_history}
            onChange={(e) => setFilters(prev => ({ ...prev, payment_history: e.target.value }))}
          >
            <option value="">All</option>
            {PAYMENT_HISTORY_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Search Applicant</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by applicant ID..."
            value={filters.search}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
      </div>

      <div className="card">
        <DataTable
          data={filteredReports}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No credit reports found"
        />
      </div>

      {showPullModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Pull Credit Report</h2>
              <button 
                className="modal-close"
                onClick={() => setShowPullModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handlePullReport}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Applicant ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={pullForm.applicant_id}
                    onChange={(e) => setPullForm({...pullForm, applicant_id: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Inquiry Type</label>
                  <select
                    className="form-select"
                    value={pullForm.inquiry_type}
                    onChange={(e) => setPullForm({...pullForm, inquiry_type: e.target.value as any})}
                    required
                  >
                    {INQUIRY_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Permissible Purpose</label>
                  <select
                    className="form-select"
                    value={pullForm.permissible_purpose || ''}
                    onChange={(e) => setPullForm({...pullForm, permissible_purpose: e.target.value as any})}
                  >
                    <option value="credit_application">Credit Application</option>
                    <option value="pre_qualification">Pre-qualification</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPullModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Pull Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showViewModal && selectedReport && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Credit Report Details</h2>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowViewModal(false)
                  setSelectedReport(null)
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Applicant ID</label>
                  <div>{selectedReport.applicant_id}</div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Overall Credit Score</label>
                  <div className={`credit-score ${getCreditScoreColor(selectedReport.credit_score)}`}>
                    {selectedReport.credit_score}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Equifax Score</label>
                  <div>{selectedReport.equifax_score}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Experian Score</label>
                  <div>{selectedReport.experian_score}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">TransUnion Score</label>
                  <div>{selectedReport.transunion_score}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Debt-to-Income Ratio</label>
                  <div>{(selectedReport.debt_to_income * 100).toFixed(1)}%</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Total Debt</label>
                  <div>${selectedReport.total_debt.toLocaleString()}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Payment History</label>
                  <div>
                    <span className={`status-pill status-${selectedReport.payment_history}`}>
                      {selectedReport.payment_history}
                    </span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Recent Delinquencies</label>
                  <div>{selectedReport.recent_delinquencies}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Report Date</label>
                  <div>{new Date(selectedReport.created_at).toLocaleString()}</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary" 
                onClick={() => {
                  setShowViewModal(false)
                  setSelectedReport(null)
                }}
              >
                Close
              </button>
            </div>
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

export default CreditReportsPage