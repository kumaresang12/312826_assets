import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_warehouses, create_warehouse, update_warehouse, delete_warehouse } from '../api-client'
import type { Warehouse, WarehouseCreate, WarehouseUpdate } from '../types'

function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<WarehouseCreate>({
    name: '',
    code: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    is_active: true
  })

  const loadData = async () => {
    try {
      const response = await get_warehouses()
      setWarehouses(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async () => {
    try {
      await create_warehouse(form)
      setToast('Warehouse created successfully')
      setShowModal(false)
      resetForm()
      loadData()
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (warehouse: Warehouse) => {
    setEditingWarehouse(warehouse)
    setForm({
      name: warehouse.name,
      code: warehouse.code,
      address: warehouse.address,
      city: warehouse.city,
      state: warehouse.state,
      zip_code: warehouse.zip_code,
      is_active: warehouse.is_active
    })
    setShowModal(true)
  }

  const handleUpdate = async () => {
    if (!editingWarehouse) return
    try {
      await update_warehouse(editingWarehouse.id, form)
      setToast('Warehouse updated successfully')
      setShowModal(false)
      setEditingWarehouse(null)
      resetForm()
      loadData()
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this warehouse?')) return
    try {
      await delete_warehouse(id)
      setToast('Warehouse deleted successfully')
      loadData()
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      name: '',
      code: '',
      address: '',
      city: '',
      state: '',
      zip_code: '',
      is_active: true
    })
  }

  const openCreateModal = () => {
    setEditingWarehouse(null)
    resetForm()
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingWarehouse(null)
    resetForm()
  }

  const columns: Column<Warehouse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'code', header: 'Code' },
    { key: 'city', header: 'City' },
    { key: 'state', header: 'State' },
    {
      key: 'is_active',
      header: 'Active',
      render: (value) => (
        <span className={`status-pill ${value ? 'status-active' : 'status-inactive'}`}>
          {value ? 'Active' : 'Inactive'}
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
        <h1 className="page-title">Warehouses</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Warehouse
        </button>
      </div>

      <DataTable 
        data={warehouses} 
        columns={columns} 
        loading={loading}
        emptyMessage="No warehouses found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingWarehouse ? 'Edit Warehouse' : 'Create Warehouse'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid form-grid-2">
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
                  <label className="form-label">Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.code}
                    onChange={(e) => setForm({...form, code: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.address || ''}
                    onChange={(e) => setForm({...form, address: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.city || ''}
                    onChange={(e) => setForm({...form, city: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.state || ''}
                    onChange={(e) => setForm({...form, state: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">ZIP Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.zip_code || ''}
                    onChange={(e) => setForm({...form, zip_code: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={form.is_active || false}
                      onChange={(e) => setForm({...form, is_active: e.target.checked})}
                    />
                    <label className="form-label">Active</label>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingWarehouse ? handleUpdate : handleCreate}
              >
                {editingWarehouse ? 'Update' : 'Create'}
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

export default WarehousesPage