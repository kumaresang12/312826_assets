import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_leave_requests, create_leave_request, update_leave_request, cancel_leave_request, get_employees } from '../api-client'
import type { LeaveRequestResponse, LeaveRequestRequest, LeaveRequestListParams, EmployeeResponse } from '../types'
import { LEAVE_TYPE_OPTIONS, STATUS_OPTIONS } from '../types'

export default function LeaveRequestsPage() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<LeaveRequestResponse[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<LeaveRequestListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editRequest, setEditRequest] = useState<LeaveRequestResponse | null>(null)
  const [form, setForm] = useState<LeaveRequestRequest>({
    employee_id: '',
    leave_type: 'annual',
    start_date: '',
    end_date: '',
    reason: '',
    half_day: false
  })
  const [submitting, setSubmitting] = useState(false)

  const loadRequests = async (params: LeaveRequestListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_leave_requests(params)
      setRequests(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployees = async () => {
    try {
      const response = await get_employees()
      setEmployees(response.data)
    } catch (err) {
      console.error('Failed to load employees:', err)
    }
  }

  useEffect(() => {
    loadRequests(filters)
  }, [filters])

  useEffect(() => {
    loadEmployees()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof LeaveRequestListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreate = async () => {
    try {
      setSubmitting(true)
      await create_leave_request(form)
      setToast('Leave request created successfully')
      setShowCreateModal(false)
      setForm({
        employee_id: '',
        leave_type: 'annual',
        start_date: '',
        end_date: '',
        reason: '',
        half_day: false
      })
      loadRequests(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (request: LeaveRequestResponse) => {
    setEditRequest(request)
    setForm({
      employee_id: request.employee_id,
      leave_type: request.leave_type,
      start_date: request.start_date,
      end_date: request.end_date,
      reason: request.reason,
      comments: request.comments,
      half_day: request.half_day || false,
      return_to_work_plan: request.return_to_work_plan
    })
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!editRequest) return
    try {
      setSubmitting(true)
      await update_leave_request(editRequest.id, form)
      setToast('Leave request updated successfully')
      setShowEditModal(false)
      setEditRequest(null)
      loadRequests(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async (id: string, employeeName: string) => {
    if (!window.confirm(`Are you sure you want to cancel the leave request for ${employeeName}?`)) return
    try {
      await cancel_leave_request(id)
      setToast('Leave request cancelled successfully')
      loadRequests(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-pending'
      case 'approved': return 'badge-approved'
      case 'rejected': return 'badge-rejected'
      case 'cancelled': return 'badge-cancelled'
      default: return 'badge-cancelled'
    }
  }

  const getLeaveTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'annual': return 'badge-annual'
      case 'sick': return 'badge-sick'
      case 'maternity': return 'badge-maternity'
      case 'paternity': return 'badge-paternity'
      case 'compassionate': return 'badge-compassionate'
      default: return 'badge-annual'
    }
  }

  const columns: Column<LeaveRequestResponse>[] = [
    { 
      key: 'employee_name', 
      header: 'Employee',
      render: (value) => <span>{value}</span>
    },
    { 
      key: 'leave_type', 
      header: 'Leave Type',
      render: (value) => <span className={`badge ${getLeaveTypeBadgeClass(String(value))}`}>{value}</span>
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'days_requested', header: 'Days' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{value}</span>
    },
    { 
      key: 'created_at', 
      header: 'Submitted',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="button button-secondary button-sm"
            onClick={() => navigate(`/requests/${row.id}`)}
          >
            View Details
          </button>
          {row.status === 'pending' && (
            <>
              <button 
                className="icon-button"
                onClick={() => handleEdit(row)}
                title="Edit"
              >
                ✏️
              </button>
              <button 
                className="icon-button"
                onClick={() => handleCancel(row.id, row.employee_name)}
                title="Cancel"
              >
                ❌
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Requests</h1>
        <p className="page-description">Manage employee leave requests and applications</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Leave Type</label>
          <select
            className="select"
            value={filters.leave_type || ''}
            onChange={(e) => handleFilterChange('leave_type', e.target.value)}
          >
            <option value="">All Types</option>
            {LEAVE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date From</label>
          <input
            className="input"
            type="date"
            value={filters.start_date_from || ''}
            onChange={(e) => handleFilterChange('start_date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date To</label>
          <input
            className="input"
            type="date"
            value={filters.start_date_to || ''}
            onChange={(e) => handleFilterChange('start_date_to', e.target.value)}
          />
        </div>
        <button 
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Request
        </button>
      </div>

      <div className="card">
        <DataTable
          data={requests}
          columns={columns}
          loading={loading}
          emptyMessage="No leave requests found"
        />
      </div>

      {error && <div className="toast toast-error">{error}</div>}
      {toast && <div className="toast toast-success">{toast}</div>}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">New Leave Request</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Employee</label>
              <select
                className="select"
                value={form.employee_id}
                onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
              >
                <option value="">Select Employee</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Leave Type</label>
              <select
                className="select"
                value={form.leave_type}
                onChange={(e) => setForm(prev => ({ ...prev, leave_type: e.target.value as any }))}
              >
                {LEAVE_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Start Date</label>
              <input
                className="input"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm(prev => ({ ...prev, start_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">End Date</label>
              <input
                className="input"
                type="date"
                value={form.end_date}
                onChange={(e) => setForm(prev => ({ ...prev, end_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={form.half_day}
                  onChange={(e) => setForm(prev => ({ ...prev, half_day: e.target.checked }))}
                />
                Half Day
              </label>
            </div>
            <div className="form-group">
              <label className="form-label required">Reason</label>
              <textarea
                className="textarea"
                value={form.reason}
                onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="Please provide reason for leave..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Comments</label>
              <textarea
                className="textarea"
                value={form.comments || ''}
                onChange={(e) => setForm(prev => ({ ...prev, comments: e.target.value }))}
                placeholder="Additional comments..."
              />
            </div>
            {(form.leave_type === 'maternity' || form.leave_type === 'paternity') && (
              <div className="form-group">
                <label className="form-label">Return to Work Plan</label>
                <textarea
                  className="textarea"
                  value={form.return_to_work_plan || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, return_to_work_plan: e.target.value }))}
                  placeholder="Return to work arrangements..."
                />
              </div>
            )}
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-primary" 
                onClick={handleCreate}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editRequest && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Leave Request</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Employee</label>
              <select
                className="select"
                value={form.employee_id}
                onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
              >
                <option value="">Select Employee</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Leave Type</label>
              <select
                className="select"
                value={form.leave_type}
                onChange={(e) => setForm(prev => ({ ...prev, leave_type: e.target.value as any }))}
              >
                {LEAVE_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Start Date</label>
              <input
                className="input"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm(prev => ({ ...prev, start_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">End Date</label>
              <input
                className="input"
                type="date"
                value={form.end_date}
                onChange={(e) => setForm(prev => ({ ...prev, end_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={form.half_day}
                  onChange={(e) => setForm(prev => ({ ...prev, half_day: e.target.checked }))}
                />
                Half Day
              </label>
            </div>
            <div className="form-group">
              <label className="form-label required">Reason</label>
              <textarea
                className="textarea"
                value={form.reason}
                onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="Please provide reason for leave..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Comments</label>
              <textarea
                className="textarea"
                value={form.comments || ''}
                onChange={(e) => setForm(prev => ({ ...prev, comments: e.target.value }))}
                placeholder="Additional comments..."
              />
            </div>
            {(form.leave_type === 'maternity' || form.leave_type === 'paternity') && (
              <div className="form-group">
                <label className="form-label">Return to Work Plan</label>
                <textarea
                  className="textarea"
                  value={form.return_to_work_plan || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, return_to_work_plan: e.target.value }))}
                  placeholder="Return to work arrangements..."
                />
              </div>
            )}
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-primary" 
                onClick={handleUpdate}
                disabled={submitting}
              >
                {submitting ? 'Updating...' : 'Update Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}