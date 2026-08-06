import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_vendor, update_vendor } from '../api-client'
import type { 
  VendorResponse, 
  VendorUpdate,
  VendorStatus,
  Category
} from '../types'
import { 
  VENDOR_STATUS_OPTIONS, 
  CATEGORY_OPTIONS 
} from '../types'

function VendorDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [vendor, setVendor] = useState<VendorResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<VendorUpdate>({})
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([])
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadVendor()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadVendor = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_vendor(id)
      setVendor(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!vendor) return
    try {
      const updateData = { ...form, preferred_categories: selectedCategories }
      const updated = await update_vendor(vendor.id, updateData)
      setVendor(updated)
      setShowEditModal(false)
      setToast('Vendor updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = () => {
    if (!vendor) return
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
    setShowEditModal(true)
  }

  const handleCategoryChange = (category: Category, checked: boolean) => {
    if (checked) {
      setSelectedCategories([...selectedCategories, category])
    } else {
      setSelectedCategories(selectedCategories.filter(c => c !== category))
    }
  }

  const getPerformanceBarColor = (score: number) => {
    if (score >= 81) return 'progress-green'
    if (score >= 61) return 'progress-yellow'
    return 'progress-red'
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Vendor Details</h1>
        </div>
        <div className="detail-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card detail-card">
              <div className="loading-skeleton" style={{ height: '12px', width: '80px', marginBottom: '4px' }}></div>
              <div className="loading-skeleton" style={{ height: '16px', width: '120px' }}></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!vendor) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Vendor Not Found</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-title">Vendor not found</div>
          <div className="empty-state-text">The vendor you're looking for doesn't exist.</div>
          <button onClick={() => navigate('/vendors')} className="btn btn-primary">
            Back to Vendors
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendor Details</h1>
        <div className="page-actions">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
          <button onClick={openEditModal} className="btn btn-primary">
            Edit
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card detail-card">
          <div className="detail-label">Vendor Code</div>
          <div className="detail-value">{vendor.vendor_code}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Name</div>
          <div className="detail-value">{vendor.name}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${vendor.status}`}>{vendor.status}</span>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Contact Email</div>
          <div className="detail-value">{vendor.contact_email}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Contact Phone</div>
          <div className="detail-value">{vendor.contact_phone || '-'}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Tax ID</div>
          <div className="detail-value">{vendor.tax_id || '-'}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Payment Terms</div>
          <div className="detail-value">{vendor.payment_terms}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Total Orders</div>
          <div className="detail-value">{vendor.total_orders}</div>
        </div>
      </div>

      <div className="detail-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card detail-card">
          <div className="detail-label">Performance Score</div>
          <div className="detail-value">
            <div style={{ width: '200px', marginBottom: '8px' }}>
              <div className="progress-bar">
                <div 
                  className={`progress-fill ${getPerformanceBarColor(vendor.performance_score)}`}
                  style={{ width: `${vendor.performance_score}%` }}
                />
              </div>
            </div>
            <div>{vendor.performance_score}%</div>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Preferred Categories</div>
          <div className="detail-value">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {vendor.preferred_categories.map(cat => (
                <span key={cat} className="status-pill">{cat}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <div style={{ padding: '20px' }}>
          <div className="detail-label">Address</div>
          <div className="detail-value" style={{ marginTop: '8px' }}>{vendor.address}</div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Vendor</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={form.name || ''}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input
                    type="email"
                    className="input"
                    value={form.contact_email || ''}
                    onChange={(e) => setForm({...form, contact_email: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="text"
                    className="input"
                    value={form.contact_phone || ''}
                    onChange={(e) => setForm({...form, contact_phone: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="textarea"
                    value={form.address || ''}
                    onChange={(e) => setForm({...form, address: e.target.value})}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tax ID</label>
                  <input
                    type="text"
                    className="input"
                    value={form.tax_id || ''}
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
                    value={form.payment_terms || ''}
                    onChange={(e) => setForm({...form, payment_terms: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={form.status || ''}
                    onChange={(e) => setForm({...form, status: e.target.value as VendorStatus})}
                  >
                    {VENDOR_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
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

export default VendorDetailPage