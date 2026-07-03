import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_products, get_categories, create_product, update_product, delete_product } from '../api-client'
import type { Product, ProductCreate, ProductUpdate, Category, ProductListParams } from '../types'
import { PRODUCT_STATUS_OPTIONS } from '../types'

function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ProductListParams>({})
  const [form, setForm] = useState<ProductCreate>({
    name: '',
    description: '',
    sku: '',
    price: 0,
    category_id: '',
    status: 'active',
    weight: 0,
    dimensions: '',
    image_url: ''
  })

  const loadData = async (filterParams: ProductListParams = {}) => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        get_products(filterParams),
        get_categories()
      ])
      setProducts(productsRes.data)
      setCategories(categoriesRes.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async () => {
    try {
      await create_product(form)
      setToast('Product created successfully')
      setShowModal(false)
      resetForm()
      loadData(filters)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (product: Product) => {
    setEditingProduct(product)
    setForm({
      name: product.name,
      description: product.description,
      sku: product.sku,
      price: product.price,
      category_id: product.category_id,
      status: product.status,
      weight: product.weight,
      dimensions: product.dimensions,
      image_url: product.image_url
    })
    setShowModal(true)
  }

  const handleUpdate = async () => {
    if (!editingProduct) return
    try {
      await update_product(editingProduct.id, form)
      setToast('Product updated successfully')
      setShowModal(false)
      setEditingProduct(null)
      resetForm()
      loadData(filters)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return
    try {
      await delete_product(id)
      setToast('Product deleted successfully')
      loadData(filters)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      sku: '',
      price: 0,
      category_id: '',
      status: 'active',
      weight: 0,
      dimensions: '',
      image_url: ''
    })
  }

  const openCreateModal = () => {
    setEditingProduct(null)
    resetForm()
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingProduct(null)
    resetForm()
  }

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const search = e.target.value
    setFilters(prev => ({ ...prev, search }))
  }

  const handleCategoryFilter = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const category_id = e.target.value || undefined
    setFilters(prev => ({ ...prev, category_id }))
  }

  const handleStatusFilter = (status: string, checked: boolean) => {
    setFilters(prev => {
      const currentStatus = prev.status || []
      if (checked) {
        return { ...prev, status: [...currentStatus, status] }
      } else {
        return { ...prev, status: currentStatus.filter(s => s !== status) }
      }
    })
  }

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId)
    return category?.name || 'Unknown'
  }

  const columns: Column<Product>[] = [
    {
      key: 'image_url',
      header: 'Image',
      render: (value) => value ? 
        <img src={String(value)} alt="Product" className="product-image" /> :
        <div className="placeholder-image">No Image</div>
    },
    { key: 'name', header: 'Name' },
    { key: 'sku', header: 'SKU' },
    {
      key: 'category_id',
      header: 'Category',
      render: (value) => getCategoryName(String(value))
    },
    {
      key: 'price',
      header: 'Price',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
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
        <h1 className="page-title">Products</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Product
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search products..."
            value={filters.search || ''}
            onChange={handleSearch}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select 
            className="form-select" 
            value={filters.category_id || ''} 
            onChange={handleCategoryFilter}
          >
            <option value="">All Categories</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <div>
            {PRODUCT_STATUS_OPTIONS.map(status => (
              <div key={status} className="form-checkbox">
                <input
                  type="checkbox"
                  checked={filters.status?.includes(status) || false}
                  onChange={(e) => handleStatusFilter(status, e.target.checked)}
                />
                <span>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable 
        data={products} 
        columns={columns} 
        loading={loading}
        emptyMessage="No products found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingProduct ? 'Edit Product' : 'Create Product'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SKU *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.sku}
                    onChange={(e) => setForm({...form, sku: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={form.price}
                    onChange={(e) => setForm({...form, price: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={form.category_id}
                    onChange={(e) => setForm({...form, category_id: e.target.value})}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({...form, status: e.target.value as any})}
                    required
                  >
                    {PRODUCT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Weight</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={form.weight || ''}
                    onChange={(e) => setForm({...form, weight: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Dimensions</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.dimensions || ''}
                    onChange={(e) => setForm({...form, dimensions: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Image URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={form.image_url || ''}
                    onChange={(e) => setForm({...form, image_url: e.target.value})}
                  />
                </div>
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    value={form.description || ''}
                    onChange={(e) => setForm({...form, description: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingProduct ? handleUpdate : handleCreate}
              >
                {editingProduct ? 'Update' : 'Create'}
              </button>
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

export default ProductsPage