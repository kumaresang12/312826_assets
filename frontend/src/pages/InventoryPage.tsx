import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { InventoryResponse, InventoryUpdateRequest, InventoryListParams, ProductResponse } from '../types'
import { get_inventory_items, update_inventory, get_products } from '../api-client'

function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryResponse[]>([])
  const [products, setProducts] = useState<ProductResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<InventoryListParams>({})
  const [showUpdateModal, setShowUpdateModal] = useState(false)
  const [updatingItem, setUpdatingItem] = useState<InventoryResponse | null>(null)
  const [updateForm, setUpdateForm] = useState<InventoryUpdateRequest>({
    quantity_in_stock: 0,
    low_stock_threshold: 0
  })
  const [toast, setToast] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadData = async (filterParams: InventoryListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const [inventoryRes, productsRes] = await Promise.all([
        get_inventory_items(filterParams),
        get_products()
      ])
      setInventory(inventoryRes)
      setProducts(productsRes.data)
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

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!updatingItem) return
    try {
      await update_inventory(updatingItem.product_id, updateForm)
      setShowUpdateModal(false)
      setUpdatingItem(null)
      setToast('Inventory updated successfully')
      loadData(filters)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleUpdate = (item: InventoryResponse) => {
    setUpdatingItem(item)
    setUpdateForm({
      quantity_in_stock: item.quantity_in_stock,
      low_stock_threshold: item.low_stock_threshold
    })
    setShowUpdateModal(true)
  }

  const columns: Column<InventoryResponse>[] = [
    { key: 'product_name', header: 'Product' },
    { key: 'quantity_in_stock', header: 'In Stock' },
    { key: 'low_stock_threshold', header: 'Low Stock Threshold' },
    { 
      key: 'is_low_stock', 
      header: 'Status',
      render: (value) => (
        value ? <span className="low-stock-badge">Low Stock</span> : null
      )
    },
    { 
      key: 'updated_at', 
      header: 'Last Updated',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'product_id',
      header: 'Actions',
      render: (_, item) => (
        <div className="actions">
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => handleUpdate(item)}
          >
            Update Stock
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Inventory</h1>
        <button 
          className="btn btn-primary"
          onClick={() => loadData(filters)}
        >
          Refresh
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="filters">
        <div className="filter-checkbox">
          <input
            type="checkbox"
            id="low-stock-filter"
            checked={filters.low_stock_only || false}
            onChange={(e) => setFilters({ ...filters, low_stock_only: e.target.checked })}
          />
          <label htmlFor="low-stock-filter">Show low stock only</label>
        </div>
        <select
          className="filter-select"
          value={filters.product_id || ''}
          onChange={(e) => setFilters({ ...filters, product_id: e.target.value || undefined })}
        >
          <option value="">All Products</option>
          {products.map(product => (
            <option key={product.id} value={product.id}>{product.name}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={inventory}
        columns={columns}
        loading={loading}
        emptyMessage="No inventory items found."
      />

      {showUpdateModal && updatingItem && (
        <div className="modal-overlay" onClick={() => setShowUpdateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Update Inventory - {updatingItem.product_name}</h2>
            <form onSubmit={handleUpdateSubmit}>
              <div className="form-group">
                <label className="form-label">Quantity in Stock *</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={updateForm.quantity_in_stock}
                  onChange={(e) => setUpdateForm({ ...updateForm, quantity_in_stock: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Low Stock Threshold *</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={updateForm.low_stock_threshold}
                  onChange={(e) => setUpdateForm({ ...updateForm, low_stock_threshold: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setShowUpdateModal(false)}>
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

export default InventoryPage