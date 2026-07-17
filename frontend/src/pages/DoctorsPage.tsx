import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client'
import type { DoctorResponse, DoctorRequest, DoctorListParams } from '../types'
import { DOCTOR_STATUS_OPTIONS } from '../types'

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<DoctorResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DoctorListParams>({})
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)

  const [form, setForm] = useState<DoctorRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    specialization: '',
    license_number: '',
    years_of_experience: 0,
    consultation_fee: 0,
    status: 'active'
  })

  useEffect(() => {
    loadData({ ...filters, page, page_size: pageSize })
  }, [filters, page, pageSize])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async (params: DoctorListParams) => {
    try {
      setLoading(true)
      const response = await get_doctors(params)
      setDoctors(response.doctors)
      setTotal(response.total)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingDoctor) {
        const updated = await update_doctor(editingDoctor.id, form)
        setDoctors(doctors.map(d => d.id === updated.id ? updated : d))
        setToast('Doctor updated successfully')
      } else {
        const created = await create_doctor(form)
        setDoctors([...doctors, created])
        setToast('Doctor created successfully')
      }
      setShowModal(false)
      setEditingDoctor(null)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this doctor?')) return
    try {
      await delete_doctor(id)
      setDoctors(doctors.filter(d => d.id !== id))
      setToast('Doctor deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (doctor: DoctorResponse) => {
    setEditingDoctor(doctor)
    setForm({
      first_name: doctor.first_name,
      last_name: doctor.last_name,
      email: doctor.email,
      phone: doctor.phone,
      specialization: doctor.specialization,
      license_number: doctor.license_number,
      years_of_experience: doctor.years_of_experience || 0,
      consultation_fee: doctor.consultation_fee || 0,
      status: doctor.status
    })
    setShowModal(true)
  }

  const handleStatusChange = async (doctor: DoctorResponse, newStatus: string) => {
    try {
      const updated = await update_doctor(doctor.id, { ...doctor, status: newStatus as any })
      setDoctors(doctors.map(d => d.id === updated.id ? updated : d))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      specialization: '',
      license_number: '',
      years_of_experience: 0,
      consultation_fee: 0,
      status: 'active'
    })
  }

  const openCreateModal = () => {
    setEditingDoctor(null)
    resetForm()
    setShowModal(true)
  }

  const columns: Column<DoctorResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'years_of_experience', header: 'Experience' },
    { 
      key: 'consultation_fee', 
      header: 'Fee',
      render: (value) => value ? `$${value}` : '-'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {DOCTOR_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            onClick={() => handleEdit(row)}
            className="icon-btn"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="icon-btn delete"
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Doctor
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <input
            type="text"
            placeholder="Search by name..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="form-input"
          />
        </div>
        <div className="form-group">
          <input
            type="text"
            placeholder="Specialization..."
            value={filters.specialization || ''}
            onChange={(e) => setFilters({ ...filters, specialization: e.target.value })}
            className="form-input"
          />
        </div>
        <div className="form-group">
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
            className="form-select"
          >
            <option value="">All Status</option>
            {DOCTOR_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">Loading doctors...</div>
      ) : (
        <DataTable data={doctors} columns={columns} />
      )}

      {total > pageSize && (
        <div className="pagination">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="btn btn-secondary btn-sm"
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {Math.ceil(total / pageSize)} ({total} total)
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= Math.ceil(total / pageSize)}
            className="btn btn-secondary btn-sm"
          >
            Next
          </button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingDoctor ? 'Edit Doctor' : 'Add Doctor'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    required
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Specialization *</label>
                  <input
                    type="text"
                    required
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input
                    type="text"
                    required
                    value={form.license_number}
                    onChange={(e) => setForm({ ...form, license_number: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Years of Experience</label>
                  <input
                    type="number"
                    min="0"
                    value={form.years_of_experience || ''}
                    onChange={(e) => setForm({ ...form, years_of_experience: Number(e.target.value) })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.consultation_fee || ''}
                    onChange={(e) => setForm({ ...form, consultation_fee: Number(e.target.value) })}
                    className="form-input"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  value={form.status || 'active'}
                  onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  className="form-select"
                >
                  {DOCTOR_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingDoctor ? 'Update' : 'Create'} Doctor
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