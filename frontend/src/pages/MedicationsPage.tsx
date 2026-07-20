import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_medications, create_medication, update_medication, delete_medication } from '../api-client'
import type { MedicationResponse, MedicationRequest, MedicationsListParams } from '../types'
import { MEDICATION_CATEGORY_OPTIONS } from '../types'

export default function MedicationsPage() {
  const [medications, setMedications] = useState<MedicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<MedicationsListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingMedication, setEditingMedication] = useState<MedicationResponse | null>(null)
  const [form, setForm] = useState<MedicationRequest>({
    name: '',
    category: 'other',
    description: '',
    unit_price: 0,
    stock_quantity: 0,
    manufacturer: '',
    expiry_date: ''
  })
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 20 })
  const [toast, setToast] = useState<string | null>(null)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])

  useEffect(() => {
    loadMedications()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadMedications = async () => {
    try {
      setLoading(true)
      const response = await get_medications(filters)
      setMedications(response.medications)
      setPagination({ total: response.total, page: response.page, page_size: response.page_size })
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingMedication) {
        await update_medication(editingMedication.id, form)
        setToast('Medication updated successfully')
      } else {
        await create_medication(form)
        setToast('Medication created successfully')
      }
      setShowModal(false)
      setEditingMedication(null)
      loadMedications()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (medication: MedicationResponse) => {
    setEditingMedication(medication)
    setForm({
      name: medication.name,
      category: medication.category,
      description: medication.description || '',
      unit_price: medication.unit_price,
      stock_quantity: medication.stock_quantity,
      manufacturer: medication.manufacturer || '',
      expiry_date: medication.expiry_date || ''
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this medication?')) {
      try {
        await delete_medication(id)
        setToast('Medication deleted successfully')
        loadMedications()
      } catch (err) {
        setToast((err as Error).message)
      }
    }
  }

  const openCreateModal = () => {
    setEditingMedication(null)
    setForm({
      name: '',
      category: 'other',
      description: '',
      unit_price: 0,
      stock_quantity: 0,
      manufacturer: '',
      expiry_date: ''
    })
    setShowModal(true)
  }

  const handleCategoryChange = (category: string, checked: boolean) => {
    let newCategories = [...selectedCategories]
    if (checked) {
      newCategories.push(category)
    } else {
      newCategories = newCategories.filter(c => c !== category)
    }
    setSelectedCategories(newCategories)
    setFilters({ ...filters, category: newCategories.length > 0 ? newCategories : undefined })
  }

  const columns: Column<MedicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category' },
    { 
      key: 'unit_price', 
      header: 'Unit Price',
      render: (value) => formatCurrency(Number(value))
    },
    { 
      key: 'stock_quantity', 
      header: 'Stock',
      render: (value) => {
        const stock = Number(value)
        return (
          <span className={stock < 10 ? 'stock-warning' : ''}>
            {stock}
            {stock < 10 && ' ⚠️'}
          </span>
        )
      }
    },
    { key: 'manufacturer', header: 'Manufacturer' },
    { key: 'expiry_date', header: 'Expiry Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button 
            className="btn btn-sm btn-primary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pharmacy Inventory</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Medication
        </button>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search medications..."
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Categories</label>
            <div className="multi-select">
              {selectedCategories.length > 0 && (
                <div className="multi-select-tags">
                  {selectedCategories.map(category => (
                    <span key={category} className="tag">
                      {category}
                      <button
                        type="button"
                        className="tag-remove"
                        onClick={() => handleCategoryChange(category, false)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {MEDICATION_CATEGORY_OPTIONS.map(category => (
                <label key={category} className="form-checkbox">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={selectedCategories.includes(category)}
                    onChange={(e) => handleCategoryChange(category, e.target.checked)}
                  />
                  {category}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                className="checkbox-input"
                onChange={(e) => setFilters({ ...filters, in_stock: e.target.checked ? true : undefined })}
              />
              In Stock Only
            </label>
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Medication Inventory</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={medications}
            columns={columns}
            loading={loading}
            emptyMessage="No medications found. Add a new medication to get started."
          />
          
          {medications.length > 0 && (
            <div className="pagination">
              <button 
                className="btn btn-secondary" 
                disabled={pagination.page <= 1}
                onClick={() => setFilters({ ...filters, page: pagination.page - 1 })}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {pagination.page} of {Math.ceil(pagination.total / pagination.page_size)}
              </span>
              <button 
                className="btn btn-secondary"
                disabled={pagination.page >= Math.ceil(pagination.total / pagination.page_size)}
                onClick={() => setFilters({ ...filters, page: pagination.page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingMedication ? 'Edit Medication' : 'Add New Medication'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-select"
                      required
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                    >
                      {MEDICATION_CATEGORY_OPTIONS.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit Price *</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      required
                      value={form.unit_price}
                      onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Stock Quantity *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      value={form.stock_quantity}
                      onChange={(e) => setForm({ ...form, stock_quantity: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manufacturer</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.manufacturer}
                      onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiry Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.expiry_date}
                      onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingMedication ? 'Update' : 'Add'} Medication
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