import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_staff, create_staff, update_staff } from '../api-client'
import type { StaffResponse, StaffListParams, StaffRequest } from '../types'
import { STAFF_ROLE_OPTIONS } from '../types'

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<StaffListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffResponse | null>(null)
  const [form, setForm] = useState<StaffRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    role: 'teacher',
    hire_date: '',
    active: true,
    qualifications: '',
    subjects: []
  })
  const [subjectsText, setSubjectsText] = useState('')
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
      const result = await get_staff({ ...filters, page, page_size: pageSize })
      setStaff(result.staff)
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
    
    let subjects: string[] = []
    if (subjectsText.trim()) {
      try {
        subjects = JSON.parse(subjectsText)
        if (!Array.isArray(subjects)) {
          throw new Error('Must be an array')
        }
      } catch {
        setToast('Subjects must be a valid JSON array (e.g., ["Math", "Science"])')
        setSubmitting(false)
        return
      }
    }

    const formData = { ...form, subjects }
    
    try {
      if (editingStaff) {
        const updated = await update_staff(editingStaff.id, formData)
        setStaff(prev => prev.map(s => s.id === updated.id ? updated : s))
        setToast('Staff member updated successfully')
      } else {
        const created = await create_staff(formData)
        setStaff(prev => [created, ...prev])
        setToast('Staff member created successfully')
      }
      setShowModal(false)
      setEditingStaff(null)
      resetForm()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (staffMember: StaffResponse) => {
    setEditingStaff(staffMember)
    setForm({
      first_name: staffMember.first_name,
      last_name: staffMember.last_name,
      email: staffMember.email,
      phone: staffMember.phone || '',
      role: staffMember.role,
      hire_date: staffMember.hire_date || '',
      active: staffMember.active,
      qualifications: staffMember.qualifications || '',
      subjects: staffMember.subjects || []
    })
    setSubjectsText(JSON.stringify(staffMember.subjects || [], null, 2))
    setShowModal(true)
  }

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      role: 'teacher',
      hire_date: '',
      active: true,
      qualifications: '',
      subjects: []
    })
    setSubjectsText('')
  }

  const handleFilterChange = (key: keyof StaffListParams, value: string | boolean) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
      page: 1
    }))
    setPage(1)
  }

  const columns: Column<StaffResponse>[] = [
    { key: 'employee_id', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { 
      key: 'role', 
      header: 'Role',
      render: (value) => (
        <span className={`role-pill role-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'active', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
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
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Staff</h1>
        <button
          onClick={() => {
            resetForm()
            setEditingStaff(null)
            setShowModal(true)
          }}
          className="btn btn-primary"
        >
          + Add Staff
        </button>
      </div>

      <div className="page-filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or employee ID..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="select"
            value={filters.role || ''}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All Roles</option>
            {STAFF_ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>{role.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">
            <input
              type="checkbox"
              checked={filters.active === true}
              onChange={(e) => handleFilterChange('active', e.target.checked ? true : '')}
              style={{ marginRight: '0.5rem' }}
            />
            Active Only
          </label>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={staff}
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
                {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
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
                    First Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Last Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Email <span className="form-required">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Role <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value as typeof form.role }))}
                    required
                  >
                    {STAFF_ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>{role.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.hire_date}
                    onChange={(e) => setForm(prev => ({ ...prev, hire_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Qualifications</label>
                  <textarea
                    className="form-textarea"
                    value={form.qualifications}
                    onChange={(e) => setForm(prev => ({ ...prev, qualifications: e.target.value }))}
                    placeholder="Degrees, certifications, etc."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Subjects (JSON Array)</label>
                  <textarea
                    className="form-textarea"
                    value={subjectsText}
                    onChange={(e) => setSubjectsText(e.target.value)}
                    placeholder='["Math", "Science", "English"]'
                    rows={3}
                  />
                  <small style={{ color: 'var(--gray-600)', fontSize: '0.75rem' }}>
                    Enter subjects as a JSON array, e.g., ["Math", "Science"]
                  </small>
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm(prev => ({ ...prev, active: e.target.checked }))}
                    />
                    Active
                  </label>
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
                  {submitting ? 'Saving...' : editingStaff ? 'Update' : 'Create'}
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