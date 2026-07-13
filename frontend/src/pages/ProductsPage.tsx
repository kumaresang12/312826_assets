import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { ProductResponse, ProductCreateRequest, ProductUpdateRequest, ProductListParams, CategoryResponse, ProductStatus } from '../types'
import { PRODUCT_STATUS_OPTIONS } from '../types'
import { get_products, create_product, update_product, delete_product, get_categories } from '../api-client'

function ProductsPage() {
  const [products, setProducts] = useState<ProductResponse[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ProductListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<ProductResponse | null>(null)
  const [createForm, setCreateForm] = useState<ProductCreateRequest>({
    name: '',
    description: '',
    price: 0,
    status: 'active',
    category_id: ''
  })
  const [editForm, setEditForm] = useState<ProductUpdateRequest>({
    name: '',
    description: '',
    price: 0,
    status: 'active',
    category_id: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadData = async (filterParams: ProductListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const [productsRes, categoriesRes] = await Promise.all([
        get_products(filterParams),
        get_categories()
      ])
      setProducts(productsRes.data)
      setCategories(categoriesRes)
    } catch (e) {
      setError((e as Error).message)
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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_product(createForm)
      setShowCreateModal(false)
      setCreateForm({ name: '', description: '', price: 0, status: 'active', category_id: '' })
      setToast('Product created successfully')
      loadData(filters)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProduct) return
    try {
      await update_product(editingProduct.id, editForm)
      setShowEditModal(false)
      setEditingProduct(null)
      setToast('Product updated successfully')
      loadData(filters)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleEdit = (product: ProductResponse) => {
    setEditingProduct(product)
    setEditForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      status: product.status,
      category_id: product.category_id
    })
    setShowEditModal(true)
  }

  const handleDelete = async (product: ProductResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${product.name}"?`)) return
    try {
      await delete_product(product.id)
      setToast('Product deleted successfully')
      loadData(filters)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const formatPrice = (price: number) => `$${price.toFixed(2)}`

  const getStatusClass = (status: ProductStatus) => {
    switch (status) {
      case 'active': return 'status-active'
      case 'inactive': return 'status-inactive'
      case 'discontinued': return 'status-discontinued'
      default: return 'status-inactive'
    }
  }

  const columns: Column<ProductResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category_name', header: 'Category' },
    { 
      key: 'price', 
      header: 'Price',
      render: (value) => formatPrice(value as number)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={getStatusClass(value as ProductStatus)}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, product) => (
        <div className="actions">
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => handleEdit(product)}
          >
            Edit
          </button>
          <button 
            className="btn btn-danger btn-sm"
            onClick={() => handleDelete(product)}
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
        <h1 className="page-title">Products</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Product
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search products..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as ProductStatus || undefined })}
        >
          <option value="">All Status</option>
          {PRODUCT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.category_id || ''}
          onChange={(e) => setFilters({ ...filters, category_id: e.target.value || undefined })}
        >
          <option value="">All Categories</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <button
          className="btn btn-primary"
          onClick={() => loadData(filters)}
        >
          Refresh
        </button>
      </div>

      <DataTable
        data={products}
        columns={columns}
        loading={loading}
        emptyMessage="No products found. Create your first product!"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Create Product</h2>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Price *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  value={createForm.price}
                  onChange={(e) => setCreateForm({ ...createForm, price: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={createForm.category_id}
                  onChange={(e) => setCreateForm({ ...createForm, category_id: e.target.value })}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as ProductStatus })}
                >
                  {PRODUCT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingProduct && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Product</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Price *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={editForm.category_id}
                  onChange={(e) => setEditForm({ ...editForm, category_id: e.target.value })}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ProductStatus })}
                >
                  {PRODUCT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}

export default ProductsPage