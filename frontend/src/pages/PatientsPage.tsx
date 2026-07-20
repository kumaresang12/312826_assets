import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_patients, create_patient, update_patient } from '../api-client'
import type { PatientResponse, PatientRequest, PatientListParams } from '../types'
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<PatientListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null)
  const [form, setForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    phone: '',
    email: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    insurance_provider: '',
    insurance_number: '',
    status: 'active'
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadPatients = async (params: PatientListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_patients(params)
      setPatients(response.data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatients(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof PatientListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingPatient) {
        const updated = await update_patient(editingPatient.id, form)
        setPatients(prev => prev.map(p => p.id === updated.id ? updated : p))
        setToast('Patient updated successfully')
      } else {
        const created = await create_patient(form)
        setPatients(prev => [created, ...prev])
        setToast('Patient created successfully')
      }
      setShowModal(false)
      setEditingPatient(null)
      setForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'male',
        phone: '',
        email: '',
        address: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        insurance_provider: '',
        insurance_number: '',
        status: 'active'
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (patient: PatientResponse) => {
    setEditingPatient(patient)
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address || '',
      emergency_contact_name: patient.emergency_contact_name || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      insurance_provider: patient.insurance_provider || '',
      insurance_number: patient.insurance_number || '',
      status: patient.status
    })
    setShowModal(true)
  }

  const handleStatusChange = async (patient: PatientResponse, newStatus: string) => {
    try {
      const updated = await update_patient(patient.id, {
        ...patient,
        status: newStatus as any
      })
      setPatients(prev => prev.map(p => p.id === updated.id ? updated : p))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { 
      key: 'first_name', 
      header: 'Full Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { 
      key: 'gender', 
      header: 'Gender',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    { key: 'insurance_provider', header: 'Insurance Provider' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {PATIENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Add Patient
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name, MRN, or phone"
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
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={patients}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No patients found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPatient ? 'Edit Patient' : 'Add New Patient'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input
                      type="date"
                      className="input"
                      required
                      value={form.date_of_birth}
                      onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Gender</label>
                    <select
                      className="select"
                      required
                      value={form.gender}
                      onChange={(e) => setForm(prev => ({ ...prev, gender: e.target.value as any }))}
                    >
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Phone</label>
                    <input
                      type="tel"
                      className="input"
                      required
                      value={form.phone}
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Email</label>
                    <input
                      type="email"
                      className="input"
                      required
                      value={form.email}
                      onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <textarea
                      className="textarea"
                      value={form.address}
                      onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="input"
                      value={form.emergency_contact_name}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={form.emergency_contact_phone}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input
                      type="text"
                      className="input"
                      value={form.insurance_provider}
                      onChange={(e) => setForm(prev => ({ ...prev, insurance_provider: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Number</label>
                    <input
                      type="text"
                      className="input"
                      value={form.insurance_number}
                      onChange={(e) => setForm(prev => ({ ...prev, insurance_number: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={form.status}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn btn-primary">
                    {submitting ? 'Saving...' : editingPatient ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}