import { useState, useEffect } from 'react'
import { get_students, create_student } from '../api-client'
import type { StudentResponse, StudentCreateRequest, StudentListParams } from '../types'
import { VERIFICATION_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filters, setFilters] = useState<StudentListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  })
  const [total, setTotal] = useState(0)
  const [form, setForm] = useState<StudentCreateRequest>({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    phone: '',
    date_of_birth: '',
    address: '',
    program: '',
    expected_start_date: '',
    emergency_contact_name: '',
    emergency_contact_phone: ''
  })

  const loadStudents = async (params: StudentListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_students({ ...filters, ...params })
      setStudents(response.students)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudents(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof StudentListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_student(form)
      setToast('Student created successfully')
      setShowCreateModal(false)
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        phone: '',
        date_of_birth: '',
        address: '',
        program: '',
        expected_start_date: '',
        emergency_contact_name: '',
        emergency_contact_phone: ''
      })
      loadStudents()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student Number' },
    { 
      key: 'first_name', 
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    { 
      key: 'verification_status', 
      header: 'Status',
      render: (status) => (
        <span className={`status-badge status-${status}`}>
          {String(status)}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (date) => formatDate(String(date))
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student registrations and profiles</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or email"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
          >
            <option value="">All statuses</option>
            {VERIFICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Program</label>
          <input
            type="text"
            className="form-input"
            placeholder="Filter by program"
            value={filters.program || ''}
            onChange={(e) => handleFilterChange('program', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Sort By</label>
          <select
            className="form-select"
            value={filters.sort_by || 'created_at'}
            onChange={(e) => handleFilterChange('sort_by', e.target.value)}
          >
            <option value="name">Name</option>
            <option value="email">Email</option>
            <option value="created_at">Created Date</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Order</label>
          <select
            className="form-select"
            value={filters.order || 'desc'}
            onChange={(e) => handleFilterChange('order', e.target.value)}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">&nbsp;</label>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Student
          </button>
        </div>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading">Loading students...</div>
      ) : (
        <>
          <DataTable data={students} columns={columns} />
          
          <div className="pagination">
            <div className="pagination-info">
              Showing {students.length} of {total} students
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === 1}
                onClick={() => handleFilterChange('page', (filters.page || 1) - 1)}
              >
                Previous
              </button>
              <span>Page {filters.page || 1}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={students.length < (filters.page_size || 20)}
                onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Student</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateStudent}>
              <div className="modal-content">
                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
                  />
                </div>

                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={form.phone}
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={form.date_of_birth}
                      onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address}
                    onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>

                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">Program *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.program}
                      onChange={(e) => setForm(prev => ({ ...prev, program: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Start Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={form.expected_start_date}
                      onChange={(e) => setForm(prev => ({ ...prev, expected_start_date: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.emergency_contact_name}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.emergency_contact_phone}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Student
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