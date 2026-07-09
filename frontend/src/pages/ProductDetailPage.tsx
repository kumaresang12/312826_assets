import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_product, update_product } from '../api-client'
import type { ProductResponse, UpdateProductRequest } from '../types'

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<ProductResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [form, setForm] = useState<UpdateProductRequest>({})

  useEffect(() => {
    if (!id) return
    loadProduct()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadProduct = async () => {
    if (!id) return
    
    try {
      setLoading(true)
      const data = await get_product(id)
      setProduct(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = () => {
    if (!product) return
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      stock_quantity: product.stock_quantity
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setUpdating(true)
    try {
      await update_product(id, form)
      setShowEditModal(false)
      setForm({})
      loadProduct()
      setToast('Product updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return <div className="loading">Loading product details...</div>
  }

  if (error || !product) {
    return (
      <div className="error">
        <p>{error || 'Product not found'}</p>
        <button className="btn btn-primary" onClick={() => navigate('/products')}>
          Back to Products
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{product.name}</h1>
          <p className="page-description">Product details and information</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/products')}>
            ← Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit Product
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Product Information</h2>
          <span className={`status-pill ${product.stock_quantity < 10 ? 'status-failed' : 'status-completed'}`}>
            {product.stock_quantity < 10 ? 'Low Stock' : 'In Stock'}
          </span>
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ marginBottom: '8px', fontSize: '16px', fontWeight: 600 }}>Basic Information</h3>
                <p><strong>Name:</strong> {product.name}</p>
                <p><strong>Category:</strong> {product.category}</p>
                <p><strong>SKU:</strong> {product.sku || 'Not set'}</p>
                <p><strong>Price:</strong> ${product.price.toFixed(2)}</p>
              </div>

              {product.description && (
                <div style={{ marginBottom: '24px' }}>
                  <h3 style={{ marginBottom: '8px', fontSize: '16px', fontWeight: 600 }}>Description</h3>
                  <p>{product.description}</p>
                </div>
              )}
            </div>

            <div>
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ marginBottom: '8px', fontSize: '16px', fontWeight: 600 }}>Inventory</h3>
                <p>
                  <strong>Stock Quantity:</strong> 
                  <span className={product.stock_quantity < 10 ? 'low-stock' : ''} style={{ marginLeft: '8px' }}>
                    {product.stock_quantity} units
                  </span>
                </p>
                {product.stock_quantity < 10 && (
                  <p style={{ color: 'var(--error-color)', fontSize: '14px', marginTop: '8px' }}>
                    ⚠️ Low stock alert - consider restocking
                  </p>
                )}
              </div>

              <div>
                <h3 style={{ marginBottom: '8px', fontSize: '16px', fontWeight: 600 }}>Timestamps</h3>
                <p><strong>Created:</strong> {new Date(product.created_at).toLocaleString()}</p>
                <p><strong>Updated:</strong> {new Date(product.updated_at).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Product</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Product Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={form.description || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={form.price || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.category || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock Quantity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.stock_quantity || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, stock_quantity: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Update Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  )
}