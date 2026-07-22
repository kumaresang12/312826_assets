import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_applications, create_application, update_application } from '../api-client'
import type { ApplicationResponse, ApplicationsListParams, ApplicationRequest } from '../types'
import { APPLICATION_STATUS_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ApplicationsListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingApplication, setEditingApplication] = useState<ApplicationResponse | null>(null)
  const [form, setForm] = useState<ApplicationRequest>({
    applicant_first_name: '',
    applicant_last_name: '',
    date_of_birth: '',
    grade_applied: '',
    parent_name: '',
    parent_email: '',
    parent_phone: '',
    address: '',
    previous_school: '',
    status: 'pending',
    interview_date: '',
    notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const result = await get_applications({ ...filters, page, page_size: pageSize })
      setApplications(result.applications)
      setTotal(result.total)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingApplication) {
        const updated = await update_application(editingApplication.id, form)
        setApplications(prev => prev.map(a => a.id === updated.id ? updated : a))
        setToast('Application updated successfully')
      } else {
        const created = await create_application(form)
        setApplications(prev => [created, ...prev])
        setToast('Application created successfully')
      }
      setShowModal(false)
      setEditingApplication(null)
      resetForm()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (application: ApplicationResponse) => {
    setEditingApplication(application)
    setForm({
      applicant_first_name: application.applicant_first_name,
      applicant_last_name: application.applicant_last_name,
      date_of_birth: application.date_of_birth,
      grade_applied: application.grade_applied,
      parent_name: application.parent_name,
      parent_email: application.parent_email,
      parent_phone: application.parent_phone || '',
      address: application.address || '',
      previous_school: application.previous_school || '',
      status: application.status,
      interview_date: application.interview_date || '',
      notes: application.notes || ''
    })
    setShowModal(true)
  }

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      const app = applications.find(a => a.id === id)
      if (!app) return

      const updated = await update_application(id, {
        applicant_first_name: app.applicant_first_name,
        applicant_last_name: app.applicant_last_name,
        date_of_birth: app.date_of_birth,
        grade_applied: app.grade_applied,
        parent_name: app.parent_name,
        parent_email: app.parent_email,
        parent_phone: app.parent_phone,
        address: app.address,
        previous_school: app.previous_school,
        status: newStatus as typeof app.status,
        interview_date: app.interview_date,
        notes: app.notes
      })
      setApplications(prev => prev.map(a => a.id === updated.id ? updated : a))
      setToast(`Application ${newStatus}`)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      applicant_first_name: '',
      applicant_last_name: '',
      date_of_birth: '',
      grade_applied: '',
      parent_name: '',
      parent_email: '',
      parent_phone: '',
      address: '',
      previous_school: '',
      status: 'pending',
      interview_date: '',
      notes: ''
    })
  }

  const handleFilterChange = (key: keyof ApplicationsListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1
    }))
    setPage(1)
  }

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'applicant_full_name', header: 'Applicant' },
    { key: 'grade_applied', header: 'Grade' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          style={{ border: 'none', background: 'transparent', fontSize: '0.75rem', fontWeight: '500' }}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value)}
        >
          {APPLICATION_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    { key: 'parent_email', header: 'Parent Email' },
    { 
      key: 'created_at', 
      header: 'Applied',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button
            onClick={() => handleEdit(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          {row.status === 'pending' && (
            <button
              onClick={() => handleStatusUpdate(row.id, 'approved')}
              className="btn btn-sm btn-success"
            >
              Approve
            </button>
          )}
          {row.status === 'pending' && (
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to reject this application?')) {
                  handleStatusUpdate(row.id, 'rejected')
                }
              }}
              className="btn btn-sm btn-danger"
            >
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
        <h1 className="page-title">Admissions</h1>
        <button
          onClick={() => {
            resetForm()
            setEditingApplication(null)
            setShowModal(true)
          }}
          className="btn btn-primary"
        >
          + New Application
        </button>
      </div>

      <div className="page-filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by applicant name..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade</label>
          <input
            type="text"
            className="input"
            placeholder="e.g., 5th Grade"
            value={filters.grade || ''}
            onChange={(e) => handleFilterChange('grade', e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <DataTable
          data={applications}
          columns={columns}
          loading={loading}
        />
        {!loading && total > pageSize && (
          <div className="pagination">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn btn-secondary"
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {page} of {Math.ceil(total / pageSize)} ({total} total)
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page >= Math.ceil(total / pageSize)}
              className="btn btn-secondary"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingApplication ? 'Edit Application' : 'New Application'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Applicant First Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.applicant_first_name}
                    onChange={(e) => setForm(prev => ({ ...prev, applicant_first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Applicant Last Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.applicant_last_name}
                    onChange={(e) => setForm(prev => ({ ...prev, applicant_last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Date of Birth <span className="form-required">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Grade Applied <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., 5th Grade, Kindergarten"
                    value={form.grade_applied}
                    onChange={(e) => setForm(prev => ({ ...prev, grade_applied: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Parent Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.parent_name}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Parent Email <span className="form-required">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.parent_email}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.parent_phone}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address}
                    onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Previous School</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.previous_school}
                    onChange={(e) => setForm(prev => ({ ...prev, previous_school: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Interview Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.interview_date}
                    onChange={(e) => setForm(prev => ({ ...prev, interview_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Saving...' : editingApplication ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}