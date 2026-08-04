import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import ApprovePage from './ApprovePage'
import RejectPage from './RejectPage'
import { get_approval_queue } from '../api-client'
import type { 
  ApprovalItemResponse,
  ApprovalQueueParams,
  ApprovalStatus
} from '../types'
import { APPROVAL_STATUS_OPTIONS } from '../types'

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalItemResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ApprovalQueueParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)

  const loadData = async (filterParams: ApprovalQueueParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_approval_queue(filterParams)
      setApprovals(response.items)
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
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleApprove = (requestId: string) => {
    setSelectedRequestId(requestId)
    setShowApproveModal(true)
  }

  const handleReject = (requestId: string) => {
    setSelectedRequestId(requestId)
    setShowRejectModal(true)
  }

  const handleApprovalSuccess = () => {
    setShowApproveModal(false)
    setSelectedRequestId(null)
    setToast('Leave request approved successfully')
    loadData(filters)
  }

  const handleRejectionSuccess = () => {
    setShowRejectModal(false)
    setSelectedRequestId(null)
    setToast('Leave request rejected successfully')
    loadData(filters)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const columns: Column<ApprovalItemResponse>[] = [
    {
      key: 'employee_name',
      header: 'Employee'
    },
    {
      key: 'leave_type_name',
      header: 'Leave Type'
    },
    {
      key: 'start_date',
      header: 'Start Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'end_date',
      header: 'End Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'duration_days',
      header: 'Duration',
      render: (value) => `${value} days`
    },
    {
      key: 'submitted_at',
      header: 'Submitted',
      render: (value) => formatDateTime(String(value))
    },
    {
      key: 'is_overdue',
      header: 'Status',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {value && <span className="overdue-badge">OVERDUE</span>}
          <span style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
            Due: {formatDateTime(row.sla_due_at)}
          </span>
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-success" 
            onClick={() => handleApprove(row.leave_request_id)}
          >
            Approve
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleReject(row.leave_request_id)}
          >
            Reject
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
        <p className="page-subtitle">Review and approve pending leave requests</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Approval Queue</h2>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select 
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({...prev, status: e.target.value || undefined}))}
              >
                <option value="">All</option>
                {APPROVAL_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <DataTable
              data={approvals.map(item => ({
                ...item,
                className: item.is_overdue ? 'overdue-row' : ''
              }))}
              columns={columns}
              loading={loading}
              error={error}
              emptyMessage="No requests pending approval."
            />
          </div>
        </div>
      </div>

      {showApproveModal && selectedRequestId && (
        <ApprovePage
          requestId={selectedRequestId}
          onSuccess={handleApprovalSuccess}
          onCancel={() => {
            setShowApproveModal(false)
            setSelectedRequestId(null)
          }}
        />
      )}

      {showRejectModal && selectedRequestId && (
        <RejectPage
          requestId={selectedRequestId}
          onSuccess={handleRejectionSuccess}
          onCancel={() => {
            setShowRejectModal(false)
            setSelectedRequestId(null)
          }}
        />
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}