import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_inventory, get_warehouses, get_products, update_inventory } from '../api-client'
import type { Inventory, Warehouse, Product, InventoryListParams, InventoryUpdate } from '../types'

function InventoryPage() {
  const [inventory, setInventory] = useState<Inventory[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingInventory, setEditingInventory] = useState<Inventory | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<InventoryListParams>({})
  const [form, setForm] = useState<InventoryUpdate>({
    quantity: 0,
    low_stock_threshold: 0
  })

  const loadData = async (filterParams: InventoryListParams = {}) => {
    try {
      const [inventoryRes, warehousesRes, productsRes] = await Promise.all([
        get_inventory(filterParams),
        get_warehouses(),
        get_products()
      ])
      setInventory(inventoryRes.data)
      setWarehouses(warehousesRes.data)
      setProducts(productsRes.data)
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

  const handleEdit = (item: Inventory) => {
    setEditingInventory(item)
    setForm({
      quantity: item.quantity,
      low_stock_threshold: item.low_stock_threshold
    })
    setShowModal(true)
  }

  const handleUpdate = async () => {
    if (!editingInventory) return
    try {
      await update_inventory(editingInventory.id, form)
      setToast('Inventory updated successfully')
      setShowModal(false)
      setEditingInventory(null)
      loadData(filters)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingInventory(null)
  }

  const handleProductFilter = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const product_id = e.target.value || undefined
    setFilters(prev => ({ ...prev, product_id }))
  }

  const handleWarehouseFilter = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const warehouse_id = e.target.value || undefined
    setFilters(prev => ({ ...prev, warehouse_id }))
  }

  const handleLowStockFilter = (e: React.ChangeEvent<HTMLInputElement>) => {
    const low_stock = e.target.checked || undefined
    setFilters(prev => ({ ...prev, low_stock }))
  }

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId)
    return product?.name || 'Unknown'
  }

  const getWarehouseName = (warehouseId: string) => {
    const warehouse = warehouses.find(w => w.id === warehouseId)
    return warehouse?.name || 'Unknown'
  }

  const isLowStock = (item: Inventory) => {
    return item.available_quantity < item.low_stock_threshold
  }

  const columns: Column<Inventory>[] = [
    {
      key: 'product_id',
      header: 'Product',
      render: (value) => getProductName(String(value))
    },
    {
      key: 'warehouse_id',
      header: 'Warehouse',
      render: (value) => getWarehouseName(String(value))
    },
    { key: 'quantity', header: 'Quantity' },
    { key: 'reserved_quantity', header: 'Reserved' },
    { key: 'available_quantity', header: 'Available' },
    { key: 'low_stock_threshold', header: 'Low Stock Threshold' },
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
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Inventory</h1>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Product</label>
          <select 
            className="form-select" 
            value={filters.product_id || ''} 
            onChange={handleProductFilter}
          >
            <option value="">All Products</option>
            {products.map(product => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Warehouse</label>
          <select 
            className="form-select" 
            value={filters.warehouse_id || ''} 
            onChange={handleWarehouseFilter}
          >
            <option value="">All Warehouses</option>
            {warehouses.map(warehouse => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <div className="form-checkbox">
            <input
              type="checkbox"
              checked={filters.low_stock || false}
              onChange={handleLowStockFilter}
            />
            <label className="form-label">Low Stock Only</label>
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              {columns.map(column => (
                <th key={String(column.key)}>{column.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {inventory.map((row) => (
              <tr key={row.id} className={isLowStock(row) ? 'low-stock-row' : ''}>
                {columns.map(column => (
                  <td key={String(column.key)}>
                    {column.render 
                      ? column.render(row[column.key], row)
                      : String(row[column.key] ?? '')
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {loading && (
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p>Loading...</p>
        </div>
      )}

      {!loading && inventory.length === 0 && (
        <div className="empty-state">
          <h3>No Inventory Records</h3>
          <p>No inventory records found</p>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Update Inventory</h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={form.quantity}
                    onChange={(e) => setForm({...form, quantity: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Low Stock Threshold</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={form.low_stock_threshold || ''}
                    onChange={(e) => setForm({...form, low_stock_threshold: Number(e.target.value)})}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdate}>
                Update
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

export default InventoryPage