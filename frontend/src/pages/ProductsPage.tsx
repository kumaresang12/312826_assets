import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_products, create_product, update_product, delete_product } from '../api-client'
import type { ProductResponse, ProductListParams, CreateProductRequest, UpdateProductRequest } from '../types'

export default function ProductsPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState<ProductResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<ProductResponse | null>(null)
  const [filters, setFilters] = useState<ProductListParams>({})
  const [createForm, setCreateForm] = useState<CreateProductRequest>({
    name: '',
    price: 0,
    category: '',
    stock_quantity: 0
  })
  const [editForm, setEditForm] = useState<UpdateProductRequest>({})

  const loadProducts = async (params: ProductListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_products(params)
      setProducts(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ProductListParams, value: string | boolean) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' || value === false ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      await create_product(createForm)
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        price: 0,
        category: '',
        stock_quantity: 0
      })
      loadProducts(filters)
      setToast('Product created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEdit = (product: ProductResponse) => {
    setSelectedProduct(product)
    setEditForm({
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
    if (!selectedProduct) return

    setUpdating(true)
    try {
      await update_product(selectedProduct.id, editForm)
      setShowEditModal(false)
      setEditForm({})
      setSelectedProduct(null)
      loadProducts(filters)
      setToast('Product updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async (productId: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return
    
    setDeleting(productId)
    try {
      await delete_product(productId)
      loadProducts(filters)
      setToast('Product deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const columns: Column<ProductResponse>[] = [
    {
      key: 'name',
      header: 'Product Name',
      render: (value, row) => (
        <button 
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/products/${row.id}`)}
        >
          {String(value)}
        </button>
      )
    },
    { key: 'category', header: 'Category' },
    {
      key: 'price',
      header: 'Price',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'stock_quantity',
      header: 'Stock',
      render: (value) => (
        <span className={Number(value) < 10 ? 'low-stock' : ''}>
          {String(value)}
        </span>
      )
    },
    { key: 'sku', header: 'SKU' },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
          >
            ✏️ Edit
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleDelete(String(value))}
            disabled={deleting === String(value)}
            style={{ color: 'var(--error-color)' }}
          >
            {deleting === String(value) ? 'Deleting...' : '🗑️ Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Products</h1>
        <p className="page-description">Manage your product inventory and catalog</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Product Catalog</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => loadProducts(filters)}>
              ↻ Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              Add Product
            </button>
          </div>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Category</label>
              <input
                type="text"
                className="filter-input"
                value={filters.category || ''}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                placeholder="Filter by category..."
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">In Stock Only</label>
              <input
                type="checkbox"
                checked={filters.in_stock || false}
                onChange={(e) => handleFilterChange('in_stock', e.target.checked)}
              />
            </div>
          </div>

          <DataTable
            data={products}
            columns={columns}
            loading={loading}
            emptyMessage="No products available"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Product</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Product Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Price</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.price}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Category</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.category}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Stock Quantity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.stock_quantity}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, stock_quantity: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SKU</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.sku || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, sku: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedProduct && (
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
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={editForm.price || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock Quantity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.stock_quantity || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, stock_quantity: Number(e.target.value) }))}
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