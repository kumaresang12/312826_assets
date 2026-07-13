import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_doctors, 
  create_doctor, 
  update_doctor, 
  delete_doctor 
} from '../api-client'
import type { 
  DoctorResponse, 
  DoctorCreate, 
  DoctorUpdate, 
  DoctorListParams,
  DoctorStatus 
} from '../types'
import { DOCTOR_STATUS_OPTIONS } from '../types'

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<DoctorResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DoctorListParams>({
    page: 1,
    page_size: 20
  })
  const [total, setTotal] = useState(0)

  const [createForm, setCreateForm] = useState<DoctorCreate>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    specialization: '',
    license_number: '',
    years_experience: 0,
    consultation_fee: 0,
    status: 'active'
  })

  const [editForm, setEditForm] = useState<DoctorUpdate | null>(null)

  const loadDoctors = async (params: DoctorListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_doctors(params)
      setDoctors(response.data)
      setTotal(response.total)
    } catch (e) {
      setError((e as Error).message)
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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDoctor = await create_doctor(createForm)
      setDoctors([...doctors, newDoctor])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        specialization: '',
        license_number: '',
        years_experience: 0,
        consultation_fee: 0,
        status: 'active'
      })
      setToast('Doctor created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDoctor || !editForm) return
    try {
      const updatedDoctor = await update_doctor(editingDoctor.id, editForm)
      setDoctors(doctors.map(d => d.id === updatedDoctor.id ? updatedDoctor : d))
      setShowEditModal(false)
      setEditingDoctor(null)
      setEditForm(null)
      setToast('Doctor updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (doctor: DoctorResponse) => {
    if (!window.confirm(`Are you sure you want to delete Dr. ${doctor.first_name} ${doctor.last_name}?`)) return
    try {
      await delete_doctor(doctor.id)
      setDoctors(doctors.filter(d => d.id !== doctor.id))
      setToast('Doctor deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = (doctor: DoctorResponse) => {
    setEditingDoctor(doctor)
    setEditForm({
      first_name: doctor.first_name,
      last_name: doctor.last_name,
      email: doctor.email,
      phone: doctor.phone,
      specialization: doctor.specialization,
      years_experience: doctor.years_experience,
      consultation_fee: doctor.consultation_fee,
      status: doctor.status
    })
    setShowEditModal(true)
  }

  const columns: Column<DoctorResponse>[] = [
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'specialization', header: 'Specialization' },
    {
      key: 'years_experience',
      header: 'Experience',
      render: (value) => `${value} years`
    },
    {
      key: 'consultation_fee',
      header: 'Consultation Fee',
      render: (value) => `$${value}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">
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
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Doctor
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Manage Doctors</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => loadDoctors(filters)}>
            🔄 Refresh
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Specialization</label>
              <input
                type="text"
                className="input"
                placeholder="Search specialization"
                value={filters.specialization || ''}
                onChange={(e) => setFilters({ ...filters, specialization: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
              >
                <option value="">All</option>
                {DOCTOR_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search doctors"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
              />
            </div>
          </div>

          <DataTable data={doctors} columns={columns} loading={loading} error={error} />

          <div className="pagination">
            <div className="pagination-info">
              Showing {doctors.length} of {total} doctors
            </div>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Doctor</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-control"
                    required
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialization *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={createForm.specialization}
                    onChange={(e) => setCreateForm({ ...createForm, specialization: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={createForm.license_number}
                    onChange={(e) => setCreateForm({ ...createForm, license_number: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Years of Experience</label>
                  <input
                    type="number"
                    className="form-control"
                    value={createForm.years_experience}
                    onChange={(e) => setCreateForm({ ...createForm, years_experience: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={createForm.consultation_fee}
                    onChange={(e) => setCreateForm({ ...createForm, consultation_fee: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as DoctorStatus })}
                  >
                    {DOCTOR_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Doctor
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Doctor</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.specialization || ''}
                    onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Years of Experience</label>
                  <input
                    type="number"
                    className="form-control"
                    value={editForm.years_experience || 0}
                    onChange={(e) => setEditForm({ ...editForm, years_experience: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={editForm.consultation_fee || 0}
                    onChange={(e) => setEditForm({ ...editForm, consultation_fee: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editForm.status || 'active'}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DoctorStatus })}
                  >
                    {DOCTOR_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Doctor
                  </button>
                </div>
              </form>
            </div>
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