import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import type { MedicationResponse, MedicationRequest, MedicationListParams } from '../types'
import { get_medications, create_medication, update_medication } from '../api-client'

export default function MedicationsPage() {
  const navigate = useNavigate()
  const [medications, setMedications] = useState<MedicationResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<MedicationListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingMedication, setEditingMedication] = useState<MedicationResponse | null>(null)
  const [formData, setFormData] = useState<MedicationRequest>({
    name: '',
    generic_name: null,
    dosage: 0,
    unit: '',
    category: '',
    contraindications: null,
    side_effects: null,
    barcode: null
  })
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: MedicationListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_medications(params)
      setMedications(response.medications)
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
    
    const newDebounce = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value === '' ? undefined : value
      }))
    }, 300)
    
    setDebounce(newDebounce)
  }

  const openCreateModal = () => {
    setEditingMedication(null)
    setFormData({
      name: '',
      generic_name: null,
      dosage: 0,
      unit: '',
      category: '',
      contraindications: null,
      side_effects: null,
      barcode: null
    })
    setShowModal(true)
  }

  const openEditModal = (medication: MedicationResponse) => {
    setEditingMedication(medication)
    setFormData({
      name: medication.name,
      generic_name: medication.generic_name,
      dosage: medication.dosage,
      unit: medication.unit,
      category: medication.category,
      contraindications: medication.contraindications,
      side_effects: medication.side_effects,
      barcode: medication.barcode
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (editingMedication) {
        const updated = await update_medication(editingMedication.id, formData)
        setMedications(prev => prev.map(m => m.id === updated.id ? updated : m))
        setToast('Medication updated successfully')
      } else {
        const created = await create_medication(formData)
        setMedications(prev => [created, ...prev])
        setToast('Medication created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const columns: Column<MedicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'generic_name', header: 'Generic Name' },
    { 
      key: 'dosage', 
      header: 'Dosage + Unit',
      render: (_, row) => `${row.dosage} ${row.unit}`
    },
    { key: 'category', header: 'Category' },
    { key: 'barcode', header: 'Barcode' },
    { 
      key: 'created_at', 
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/medications/${row.id}`)}>
            Details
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

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search medications..."
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Category</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by category..."
                onChange={(e) => handleFilterChange('category', e.target.value)}
              />
            </div>
            <button className="btn btn-secondary" onClick={() => loadData(filters)}>
              🔄 Refresh
            </button>
          </div>

          <DataTable
            data={medications}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No medications found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingMedication ? 'Edit Medication' : 'Add Medication'}
              </h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Generic Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.generic_name ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, generic_name: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dosage <span className="required">*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={formData.dosage}
                      onChange={(e) => setFormData(prev => ({ ...prev, dosage: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.unit}
                      onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.category}
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Barcode</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.barcode ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, barcode: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Contraindications</label>
                    <textarea
                      className="form-textarea"
                      value={formData.contraindications ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, contraindications: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Side Effects</label>
                    <textarea
                      className="form-textarea"
                      value={formData.side_effects ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, side_effects: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save'}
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