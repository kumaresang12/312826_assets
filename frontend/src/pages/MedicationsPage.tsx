import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_medications, create_medication, update_medication } from '../api-client'
import type { MedicationResponse, MedicationRequest, MedicationListParams } from '../types'
import { MEDICATION_CATEGORY_OPTIONS } from '../types'

export default function MedicationsPage() {
  const [medications, setMedications] = useState<MedicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<MedicationListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingMedication, setEditingMedication] = useState<MedicationResponse | null>(null)
  const [form, setForm] = useState<MedicationRequest>({
    name: '',
    category: 'other',
    manufacturer: '',
    dosage: '',
    unit_price: 0,
    current_stock: 0,
    minimum_stock: 0,
    expiry_date: '',
    notes: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadMedications = async (params: MedicationListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_medications(params)
      setMedications(response.data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMedications(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof MedicationListParams, value: string | boolean) => {
    setFilters(prev => ({ 
      ...prev, 
      [key]: typeof value === 'boolean' ? value : (value || undefined)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const submitForm = {
        ...form,
        expiry_date: form.expiry_date || null
      }
      
      if (editingMedication) {
        const updated = await update_medication(editingMedication.id, submitForm)
        setMedications(prev => prev.map(m => m.id === updated.id ? updated : m))
        setToast('Medication updated successfully')
      } else {
        const created = await create_medication(submitForm)
        setMedications(prev => [created, ...prev])
        setToast('Medication created successfully')
      }
      setShowModal(false)
      setEditingMedication(null)
      setForm({
        name: '',
        category: 'other',
        manufacturer: '',
        dosage: '',
        unit_price: 0,
        current_stock: 0,
        minimum_stock: 0,
        expiry_date: '',
        notes: ''
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (medication: MedicationResponse) => {
    setEditingMedication(medication)
    setForm({
      name: medication.name,
      category: medication.category,
      manufacturer: medication.manufacturer,
      dosage: medication.dosage,
      unit_price: medication.unit_price,
      current_stock: medication.current_stock,
      minimum_stock: medication.minimum_stock,
      expiry_date: medication.expiry_date || '',
      notes: medication.notes || ''
    })
    setShowModal(true)
  }

  const columns: Column<MedicationResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { key: 'manufacturer', header: 'Manufacturer' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'current_stock', header: 'Current Stock' },
    { key: 'minimum_stock', header: 'Minimum Stock' },
    {
      key: 'unit_price',
      header: 'Unit Price',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'is_low_stock',
      header: 'Low Stock Flag',
      render: (value) => value ? <span className="badge badge-warning">Low Stock</span> : null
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
        <h1 className="page-title">Medications</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Add Medication
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or manufacturer"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All</option>
            {MEDICATION_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <div className="checkbox">
            <input
              type="checkbox"
              id="lowStock"
              checked={filters.low_stock || false}
              onChange={(e) => handleFilterChange('low_stock', e.target.checked)}
            />
            <label htmlFor="lowStock">Low Stock Only</label>
          </div>
        </div>
      </div>

      <DataTable
        data={medications}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No medications found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingMedication ? 'Edit Medication' : 'Add New Medication'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Name</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.name}
                      onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Category</label>
                    <select
                      className="select"
                      required
                      value={form.category}
                      onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value as any }))}
                    >
                      {MEDICATION_CATEGORY_OPTIONS.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Manufacturer</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.manufacturer}
                      onChange={(e) => setForm(prev => ({ ...prev, manufacturer: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Dosage</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.dosage}
                      onChange={(e) => setForm(prev => ({ ...prev, dosage: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Unit Price</label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="0"
                      step="0.01"
                      value={form.unit_price}
                      onChange={(e) => setForm(prev => ({ ...prev, unit_price: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Current Stock</label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="0"
                      value={form.current_stock}
                      onChange={(e) => setForm(prev => ({ ...prev, current_stock: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Minimum Stock</label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="0"
                      value={form.minimum_stock}
                      onChange={(e) => setForm(prev => ({ ...prev, minimum_stock: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiry Date</label>
                    <input
                      type="date"
                      className="input"
                      value={form.expiry_date || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, expiry_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={form.notes || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn btn-primary">
                    {submitting ? 'Saving...' : editingMedication ? 'Update' : 'Create'}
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