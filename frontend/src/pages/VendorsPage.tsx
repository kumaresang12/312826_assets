import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_vendors, create_vendor, update_vendor, delete_vendor } from '../api-client'
import type { 
  VendorResponse, 
  VendorListParams, 
  VendorCreate,
  VendorUpdate,
  VendorStatus,
  Category
} from '../types'
import { 
  VENDOR_STATUS_OPTIONS, 
  CATEGORY_OPTIONS 
} from '../types'

function VendorsPage() {
  const navigate = useNavigate()
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<VendorListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingVendor, setEditingVendor] = useState<VendorResponse | null>(null)
  const [form, setForm] = useState<VendorCreate>({
    name: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    tax_id: '',
    preferred_categories: [],
    payment_terms: 'Net 30',
    status: 'active'
  })
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([])
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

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
    try {
      setLoading(true)
      const data = await get_vendors(filters)
      setVendors(data.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const formData = { ...form, preferred_categories: selectedCategories }
      const newVendor = await create_vendor(formData)
      setVendors([newVendor, ...vendors])
      setShowModal(false)
      resetForm()
      setToast('Vendor created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingVendor) return
    try {
      const updateData: VendorUpdate = {
        ...form,
        preferred_categories: selectedCategories
      }
      const updated = await update_vendor(editingVendor.id, updateData)
      setVendors(vendors.map(v => v.id === updated.id ? updated : v))
      setShowModal(false)
      setEditingVendor(null)
      setToast('Vendor updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this vendor?')) return
    try {
      await delete_vendor(id)
      setVendors(vendors.filter(v => v.id !== id))
      setToast('Vendor deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusChange = async (vendorId: string, status: VendorStatus) => {
    try {
      const updated = await update_vendor(vendorId, { status })
      setVendors(vendors.map(v => v.id === updated.id ? updated : v))
      setToast('Status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      name: '',
      contact_email: '',
      contact_phone: '',
      address: '',
      tax_id: '',
      preferred_categories: [],
      payment_terms: 'Net 30',
      status: 'active'
    })
    setSelectedCategories([])
  }

  const openCreateModal = () => {
    setEditingVendor(null)
    resetForm()
    setShowModal(true)
  }

  const openEditModal = (vendor: VendorResponse) => {
    setEditingVendor(vendor)
    setForm({
      name: vendor.name,
      contact_email: vendor.contact_email,
      contact_phone: vendor.contact_phone,
      address: vendor.address,
      tax_id: vendor.tax_id,
      preferred_categories: vendor.preferred_categories,
      payment_terms: vendor.payment_terms,
      status: vendor.status
    })
    setSelectedCategories(vendor.preferred_categories)
    setShowModal(true)
  }

  const handleCategoryChange = (category: Category, checked: boolean) => {
    if (checked) {
      setSelectedCategories([...selectedCategories, category])
    } else {
      setSelectedCategories(selectedCategories.filter(c => c !== category))
    }
  }

  const handleFilterCategoryChange = (category: Category, checked: boolean) => {
    const currentCategories = filters.category || []
    let newCategories: Category[]
    
    if (checked) {
      newCategories = [...currentCategories, category]
    } else {
      newCategories = currentCategories.filter(c => c !== category)
    }
    
    setFilters({...filters, category: newCategories.length > 0 ? newCategories : undefined})
  }

  const getPerformanceBarColor = (score: number) => {
    if (score >= 81) return 'progress-green'
    if (score >= 61) return 'progress-yellow'
    return 'progress-red'
  }

  const columns: Column<VendorResponse>[] = [
    { key: 'vendor_code', header: 'Vendor Code' },
    { 
      key: 'name', 
      header: 'Name',
      render: (_, row) => (
        <button 
          onClick={() => navigate(`/vendors/${row.id}`)} 
          className="btn btn-sm btn-secondary"
          style={{ background: 'none', border: 'none', color: 'var(--color-primary)', textDecoration: 'underline', padding: 0 }}
        >
          {row.name}
        </button>
      )
    },
    { key: 'contact_email', header: 'Contact Email' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select
          className="select"
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value as VendorStatus)}
        >
          {VENDOR_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'preferred_categories', 
      header: 'Categories',
      render: (value) => {
        const categories = value as Category[]
        return (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {categories.map(cat => (
              <span key={cat} className="status-pill" style={{ fontSize: '10px' }}>{cat}</span>
            ))}
          </div>
        )
      }
    },
    { 
      key: 'performance_score', 
      header: 'Performance',
      render: (value) => {
        const score = Number(value)
        return (
          <div style={{ width: '100px' }}>
            <div className="progress-bar">
              <div 
                className={`progress-fill ${getPerformanceBarColor(score)}`}
                style={{ width: `${score}%` }}
              />
            </div>
            <div style={{ fontSize: '11px', marginTop: '2px', textAlign: 'center' }}>
              {score}%
            </div>
          </div>
        )
      }
    },
    { key: 'total_orders', header: 'Total Orders' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-sm btn-error">
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendors</h1>
        <div className="page-actions">
          <button onClick={loadData} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={openCreateModal} className="btn btn-primary">
            + Add Vendor
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as VendorStatus || undefined})}
          >
            <option value="">All</option>
            {VENDOR_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text"
            className="input"
            placeholder="Search name/email..."
            value={filters.search || ''}
            onChange={(e) => setFilters({...filters, search: e.target.value || undefined})}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Categories</label>
          <div className="checkbox-group">
            {CATEGORY_OPTIONS.map(category => (
              <div key={category} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  id={`filter-${category}`}
                  checked={filters.category?.includes(category) || false}
                  onChange={(e) => handleFilterCategoryChange(category, e.target.checked)}
                />
                <label htmlFor={`filter-${category}`} style={{ fontSize: '12px' }}>{category}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable data={vendors} columns={columns} loading={loading} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingVendor ? 'Edit Vendor' : 'Create Vendor'}
              </h2>
            </div>
            <form onSubmit={editingVendor ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Contact Email</label>
                  <input
                    type="email"
                    className="input"
                    value={form.contact_email}
                    onChange={(e) => setForm({...form, contact_email: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="text"
                    className="input"
                    value={form.contact_phone}
                    onChange={(e) => setForm({...form, contact_phone: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Address</label>
                  <textarea
                    className="textarea"
                    value={form.address}
                    onChange={(e) => setForm({...form, address: e.target.value})}
                    required
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tax ID</label>
                  <input
                    type="text"
                    className="input"
                    value={form.tax_id}
                    onChange={(e) => setForm({...form, tax_id: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Categories</label>
                  <div className="checkbox-group">
                    {CATEGORY_OPTIONS.map(category => (
                      <div key={category} className="checkbox-item">
                        <input
                          type="checkbox"
                          className="checkbox"
                          id={category}
                          checked={selectedCategories.includes(category)}
                          onChange={(e) => handleCategoryChange(category, e.target.checked)}
                        />
                        <label htmlFor={category}>{category}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <input
                    type="text"
                    className="input"
                    value={form.payment_terms}
                    onChange={(e) => setForm({...form, payment_terms: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={form.status}
                    onChange={(e) => setForm({...form, status: e.target.value as VendorStatus})}
                  >
                    {VENDOR_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingVendor ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

export default VendorsPage