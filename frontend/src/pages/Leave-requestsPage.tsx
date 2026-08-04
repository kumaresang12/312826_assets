import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_leave_requests, 
  create_leave_request, 
  update_leave_request, 
  delete_leave_request,
  get_leave_types
} from '../api-client'
import type { 
  LeaveRequestResponse, 
  LeaveRequestCreate, 
  LeaveRequestUpdate,
  LeaveRequestListParams,
  LeaveTypeResponse,
  LeaveRequestStatus,
  HalfDayType
} from '../types'
import { LEAVE_REQUEST_STATUS_OPTIONS, HALF_DAY_TYPE_OPTIONS } from '../types'

export default function LeaveRequestsPage() {
  const [requests, setRequests] = useState<LeaveRequestResponse[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingRequest, setEditingRequest] = useState<LeaveRequestResponse | null>(null)
  const [form, setForm] = useState<LeaveRequestCreate>({
    leave_type_id: '',
    start_date: '',
    end_date: '',
    reason: '',
    comments: '',
    half_day_type: null
  })
  const [filters, setFilters] = useState<LeaveRequestListParams>({})
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (filterParams: LeaveRequestListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_leave_requests(filterParams)
      setRequests(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadLeaveTypes = async () => {
    try {
      const types = await get_leave_types({ active_only: true })
      setLeaveTypes(types)
    } catch (err) {
      console.error('Failed to load leave types:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadLeaveTypes()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.leave_type_id || !form.start_date || !form.end_date || !form.reason) {
      setToast('Please fill in all required fields')
      return
    }

    setSubmitting(true)
    try {
      if (editingRequest) {
        const updated = await update_leave_request(editingRequest.id, form)
        setRequests(prev => prev.map(r => r.id === updated.id ? updated : r))
        setToast('Leave request updated successfully')
      } else {
        const created = await create_leave_request(form)
        setRequests(prev => [created, ...prev])
        setToast('Leave request created successfully')
      }
      setShowModal(false)
      setEditingRequest(null)
      setForm({
        leave_type_id: '',
        start_date: '',
        end_date: '',
        reason: '',
        comments: '',
        half_day_type: null
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (request: LeaveRequestResponse) => {
    setEditingRequest(request)
    setForm({
      leave_type_id: request.leave_type_id,
      start_date: request.start_date,
      end_date: request.end_date,
      reason: request.reason,
      comments: request.comments || '',
      half_day_type: request.half_day_type
    })
    setShowModal(true)
  }

  const handleDelete = async (request: LeaveRequestResponse) => {
    if (!window.confirm('Are you sure you want to delete this leave request?')) {
      return
    }

    try {
      await delete_leave_request(request.id)
      setRequests(prev => prev.filter(r => r.id !== request.id))
      setToast('Leave request deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusPill = (status: LeaveRequestStatus) => {
    const className = `status-pill status-${status.replace('_', '-')}`
    return <span className={className}>{status.replace('_', ' ').toUpperCase()}</span>
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<LeaveRequestResponse>[] = [
    {
      key: 'employee_name',
      header: 'Employee',
      render: (value) => value || 'N/A'
    },
    {
      key: 'leave_type_name', 
      header: 'Leave Type',
      render: (value) => value || 'N/A'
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
      render: (value) => value ? `${value} days` : 'N/A'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusPill(value as LeaveRequestStatus)
    },
    {
      key: 'reason',
      header: 'Reason'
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
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Requests</h1>
        <p className="page-subtitle">Manage your leave requests</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">All Requests</h2>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowModal(true)}
            >
              + New Request
            </button>
          </div>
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
                {LEAVE_REQUEST_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="filter-group">
              <label className="filter-label">Leave Type</label>
              <select 
                className="select"
                value={filters.leave_type || ''}
                onChange={(e) => setFilters(prev => ({...prev, leave_type: e.target.value || undefined}))}
              >
                <option value="">All</option>
                {leaveTypes.map(type => (
                  <option key={type.id} value={type.name}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Employee ID</label>
              <input 
                type="text"
                className="input"
                placeholder="Enter employee ID"
                value={filters.employee_id || ''}
                onChange={(e) => setFilters(prev => ({...prev, employee_id: e.target.value || undefined}))}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input 
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters(prev => ({...prev, date_from: e.target.value || undefined}))}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input 
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters(prev => ({...prev, date_to: e.target.value || undefined}))}
              />
            </div>
          </div>

          <DataTable
            data={requests}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No leave requests found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRequest ? 'Edit Leave Request' : 'New Leave Request'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowModal(false)
                  setEditingRequest(null)
                  setForm({
                    leave_type_id: '',
                    start_date: '',
                    end_date: '',
                    reason: '',
                    comments: '',
                    half_day_type: null
                  })
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Leave Type *</label>
                  <select
                    className="select form-input"
                    value={form.leave_type_id}
                    onChange={(e) => setForm(prev => ({...prev, leave_type_id: e.target.value}))}
                    required
                  >
                    <option value="">Select leave type</option>
                    {leaveTypes.map(type => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    type="date"
                    className="input form-input"
                    value={form.start_date}
                    onChange={(e) => setForm(prev => ({...prev, start_date: e.target.value}))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    type="date"
                    className="input form-input"
                    value={form.end_date}
                    onChange={(e) => setForm(prev => ({...prev, end_date: e.target.value}))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="textarea form-input"
                    value={form.reason}
                    onChange={(e) => setForm(prev => ({...prev, reason: e.target.value}))}
                    placeholder="Enter reason for leave"
                    maxLength={500}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Comments</label>
                  <textarea
                    className="textarea form-input"
                    value={form.comments}
                    onChange={(e) => setForm(prev => ({...prev, comments: e.target.value}))}
                    placeholder="Additional comments (optional)"
                    maxLength={1000}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Half Day Type</label>
                  <div className="radio-group">
                    <div className="radio-option">
                      <input
                        type="radio"
                        name="half_day_type"
                        value=""
                        checked={form.half_day_type === null}
                        onChange={() => setForm(prev => ({...prev, half_day_type: null}))}
                      />
                      <label>Full Day</label>
                    </div>
                    {HALF_DAY_TYPE_OPTIONS.map(type => (
                      <div key={type} className="radio-option">
                        <input
                          type="radio"
                          name="half_day_type"
                          value={type}
                          checked={form.half_day_type === type}
                          onChange={(e) => setForm(prev => ({...prev, half_day_type: e.target.value as HalfDayType}))}
                        />
                        <label>{type.charAt(0).toUpperCase() + type.slice(1)}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false)
                    setEditingRequest(null)
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (editingRequest ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}