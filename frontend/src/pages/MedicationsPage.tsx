import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_medications, create_medication, update_medication } from '../api-client'
import type { MedicationResponse, MedicationListParams, CreateMedicationInput, UpdateMedicationInput } from '../types'
import { DOSAGE_FORM_OPTIONS } from '../types'

export default function MedicationsPage() {
  const [medications, setMedications] = useState<MedicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingMedication, setEditingMedication] = useState<MedicationResponse | null>(null)
  const [filters, setFilters] = useState<MedicationListParams>({})
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [form, setForm] = useState<CreateMedicationInput>({
    name: '',
    ndc: '',
    strength: '',
    dosage_form: 'tablet',
    therapeutic_class: '',
    manufacturer: null,
    warnings: null,
    interactions: null,
    is_controlled: false,
    is_active: true
  })

  const loadData = async (params: MedicationListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_medications(params)
      setMedications(response.medications)
      setError(null)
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
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof MedicationListParams, value: string) => {
    if (debounce) clearTimeout(debounce)
    
    const timer = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value === '' ? undefined : value
      }))
    }, 300)
    
    setDebounce(timer)
  }

  const handleFormFilter = (form: string) => {
    setFilters(prev => ({
      ...prev,
      form: form === 'all' ? undefined : form as any
    }))
  }

  const openCreateModal = () => {
    setEditingMedication(null)
    setForm({
      name: '',
      ndc: '',
      strength: '',
      dosage_form: 'tablet',
      therapeutic_class: '',
      manufacturer: null,
      warnings: null,
      interactions: null,
      is_controlled: false,
      is_active: true
    })
    setShowModal(true)
  }

  const openEditModal = (medication: MedicationResponse) => {
    setEditingMedication(medication)
    setForm({
      name: medication.name,
      ndc: medication.ndc,
      strength: medication.strength,
      dosage_form: medication.dosage_form,
      therapeutic_class: medication.therapeutic_class,
      manufacturer: medication.manufacturer,
      warnings: medication.warnings,
      interactions: medication.interactions,
      is_controlled: medication.is_controlled ?? false,
      is_active: medication.is_active ?? true
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const data: UpdateMedicationInput = {
        ...form,
        manufacturer: form.manufacturer || null,
        warnings: form.warnings || null,
        interactions: form.interactions || null,
        is_controlled: form.is_controlled ?? false,
        is_active: form.is_active ?? true
      }

      if (editingMedication) {
        const updated = await update_medication(editingMedication.id, data)
        setMedications(prev => prev.map(m => m.id === updated.id ? updated : m))
        setToast('Medication updated successfully')
      } else {
        const created = await create_medication(data)
        setMedications(prev => [...prev, created])
        setToast('Medication created successfully')
      }
      
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getDosageFormBadge = (form: string) => {
    const className = `badge badge-${form}`
    return <span className={className}>{form}</span>
  }

  const getControlledBadge = (isControlled: boolean) => {
    if (!isControlled) return null
    return <span className="badge badge-controlled">CONTROLLED</span>
  }

  const getActiveBadge = (isActive: boolean) => {
    const className = isActive ? 'badge badge-active' : 'badge badge-inactive'
    const text = isActive ? 'ACTIVE' : 'INACTIVE'
    return <span className={className}>{text}</span>
  }

  const columns: Column<MedicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'ndc', header: 'NDC' },
    { key: 'strength', header: 'Strength' },
    { key: 'dosage_form', header: 'Form', render: (value) => getDosageFormBadge(String(value)) },
    { key: 'therapeutic_class', header: 'Class' },
    { key: 'is_controlled', header: 'Controlled', render: (value) => getControlledBadge(Boolean(value)) },
    { key: 'is_active', header: 'Status', render: (value) => getActiveBadge(Boolean(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medications</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Medication
        </button>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or NDC"
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Form</label>
          <select
            className="form-select"
            onChange={(e) => handleFormFilter(e.target.value)}
          >
            <option value="all">All</option>
            {DOSAGE_FORM_OPTIONS.map(form => (
              <option key={form} value={form}>{form}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Class</label>
          <input
            type="text"
            className="form-input"
            placeholder="Therapeutic class"
            onChange={(e) => handleFilterChange('class', e.target.value)}
          />
        </div>
        <div className="form-group">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <DataTable
        data={medications}
        columns={columns}
        loading={loading}
        emptyMessage="No medications found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingMedication ? 'Edit Medication' : 'Add Medication'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">NDC *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.ndc}
                      onChange={(e) => setForm(prev => ({ ...prev, ndc: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Strength *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.strength}
                      onChange={(e) => setForm(prev => ({ ...prev, strength: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dosage Form *</label>
                    <select
                      className="form-select"
                      value={form.dosage_form}
                      onChange={(e) => setForm(prev => ({ ...prev, dosage_form: e.target.value as any }))}
                      required
                    >
                      {DOSAGE_FORM_OPTIONS.map(form => (
                        <option key={form} value={form}>{form}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Therapeutic Class *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.therapeutic_class}
                      onChange={(e) => setForm(prev => ({ ...prev, therapeutic_class: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manufacturer</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.manufacturer || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, manufacturer: e.target.value || null }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Warnings</label>
                  <textarea
                    className="form-textarea"
                    value={form.warnings || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, warnings: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Interactions</label>
                  <textarea
                    className="form-textarea"
                    value={form.interactions || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, interactions: e.target.value || null }))}
                  />
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="is_controlled"
                    checked={form.is_controlled}
                    onChange={(e) => setForm(prev => ({ ...prev, is_controlled: e.target.checked }))}
                  />
                  <label htmlFor="is_controlled">Controlled Substance</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={form.is_active}
                    onChange={(e) => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                  />
                  <label htmlFor="is_active">Active</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingMedication ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}