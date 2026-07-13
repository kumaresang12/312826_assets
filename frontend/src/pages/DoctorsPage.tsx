import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_doctors, create_doctor, update_doctor, delete_doctor } from '../api-client'
import type { DoctorResponse, DoctorRequest, DoctorListParams, Specialization, DoctorStatus } from '../types'
import { SPECIALIZATION_OPTIONS, DOCTOR_STATUS_OPTIONS } from '../types'

function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DoctorListParams>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<DoctorResponse | null>(null)
  const [formData, setFormData] = useState<DoctorRequest>({
    name: '',
    specialization: 'general',
    email: '',
    phone: '',
    license_number: '',
    status: 'active'
  })
  const [submitting, setSubmitting] = useState(false)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadDoctors = async (params: DoctorListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_doctors(params)
      setDoctors(response.doctors)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDoctors(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof DoctorListParams, value: string) => {
    if (key === 'search') {
      if (searchDebounce) clearTimeout(searchDebounce)
      setSearchDebounce(setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value || undefined }))
      }, 300))
    } else {
      setFilters(prev => ({ ...prev, [key]: value || undefined }))
    }
  }

  const openCreateModal = () => {
    setFormData({
      name: '',
      specialization: 'general',
      email: '',
      phone: '',
      license_number: '',
      status: 'active'
    })
    setEditingDoctor(null)
    setModalOpen(true)
  }

  const openEditModal = (doctor: DoctorResponse) => {
    setFormData({
      name: doctor.name,
      specialization: doctor.specialization,
      email: doctor.email,
      phone: doctor.phone,
      license_number: doctor.license_number,
      status: doctor.status
    })
    setEditingDoctor(doctor)
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingDoctor) {
        const updated = await update_doctor(editingDoctor.id, formData)
        setDoctors(prev => prev.map(d => d.id === editingDoctor.id ? updated : d))
        setToast('Doctor updated successfully')
      } else {
        const created = await create_doctor(formData)
        setDoctors(prev => [...prev, created])
        setToast('Doctor created successfully')
      }
      setModalOpen(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this doctor?')) return
    try {
      await delete_doctor(id)
      setDoctors(prev => prev.filter(d => d.id !== id))
      setToast('Doctor deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (doctor: DoctorResponse, newStatus: DoctorStatus) => {
    try {
      const updated = await update_doctor(doctor.id, { ...doctor, status: newStatus })
      setDoctors(prev => prev.map(d => d.id === doctor.id ? updated : d))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<DoctorResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className={`status-pill status-${row.status}`}
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value as DoctorStatus)}
        >
          {DOCTOR_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Doctor
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search by name or specialization..."
          className="filter-input"
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
        <select
          className="filter-input"
          onChange={(e) => handleFilterChange('specialization', e.target.value)}
        >
          <option value="">All Specializations</option>
          {SPECIALIZATION_OPTIONS.map(spec => (
            <option key={spec} value={spec}>{spec}</option>
          ))}
        </select>
        <select
          className="filter-input"
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Status</option>
          {DOCTOR_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={() => loadDoctors(filters)}>
          🔄 Refresh
        </button>
      </div>

      <DataTable
        data={doctors}
        columns={columns}
        loading={loading}
        emptyMessage="No doctors found"
      />

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingDoctor ? 'Edit Doctor' : 'Create Doctor'}
              </h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Specialization *</label>
                <select
                  className="form-select"
                  value={formData.specialization}
                  onChange={(e) => setFormData(prev => ({ ...prev, specialization: e.target.value as Specialization }))}
                  required
                >
                  {SPECIALIZATION_OPTIONS.map(spec => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">License Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.license_number}
                  onChange={(e) => setFormData(prev => ({ ...prev, license_number: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as DoctorStatus }))}
                >
                  {DOCTOR_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingDoctor ? 'Update' : 'Create')}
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

export default DoctorsPage