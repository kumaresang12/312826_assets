import { useState, useEffect } from 'react'
import { get_drivers, create_driver, update_driver, delete_driver } from '../api-client'
import type { DriverResponse, DriverRequest, DriverListParams } from '../types'
import { DRIVER_STATUS_OPTIONS, LICENSE_CLASS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function DriversPage() {
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingDriver, setEditingDriver] = useState<DriverResponse | null>(null)
  const [filters, setFilters] = useState<DriverListParams>({})
  const [toast, setToast] = useState<string | null>(null)

  const [formData, setFormData] = useState<DriverRequest>({
    first_name: '',
    last_name: '',
    license_number: '',
    license_class: 'Regular',
    phone: '',
    email: '',
    status: 'available',
    license_expiry: undefined,
    hire_date: undefined
  })

  const loadDrivers = async (params: DriverListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_drivers(params)
      setDrivers(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDrivers(filters)
  }, [filters])

  const handleFilterChange = (key: keyof DriverListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDriver = await create_driver(formData)
      setDrivers(prev => [newDriver, ...prev])
      setShowCreateModal(false)
      setFormData({
        first_name: '',
        last_name: '',
        license_number: '',
        license_class: 'Regular',
        phone: '',
        email: '',
        status: 'available',
        license_expiry: undefined,
        hire_date: undefined
      })
      setToast('Driver created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDriver) return
    try {
      const updatedDriver = await update_driver(editingDriver.id, formData)
      setDrivers(prev => prev.map(d => d.id === editingDriver.id ? updatedDriver : d))
      setEditingDriver(null)
      setToast('Driver updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this driver?')) return
    try {
      await delete_driver(id)
      setDrivers(prev => prev.filter(d => d.id !== id))
      setToast('Driver deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (driver: DriverResponse) => {
    setFormData({
      first_name: driver.first_name,
      last_name: driver.last_name,
      license_number: driver.license_number,
      license_class: driver.license_class,
      phone: driver.phone,
      email: driver.email,
      status: driver.status,
      license_expiry: driver.license_expiry,
      hire_date: driver.hire_date
    })
    setEditingDriver(driver)
  }

  const columns: Column<DriverResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { 
      key: 'license_class', 
      header: 'License Class',
      render: (value) => <span style={{ textTransform: 'uppercase' }}>{String(value)}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    { 
      key: 'license_expiry', 
      header: 'License Expiry',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)}>
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Drivers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Driver
        </button>
      </div>
      
      <div className="page-content">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All</option>
              {DRIVER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">License Class</label>
            <select 
              className="filter-select"
              value={filters.license_class || ''}
              onChange={(e) => handleFilterChange('license_class', e.target.value)}
            >
              <option value="">All</option>
              {LICENSE_CLASS_OPTIONS.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Search drivers..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          
          <button className="btn btn-secondary" onClick={() => loadDrivers(filters)}>
            🔄 Refresh
          </button>
        </div>

        {loading && <div className="loading-spinner"></div>}
        {error && <div className="toast error">{error}</div>}
        
        <DataTable data={drivers} columns={columns} />
      </div>

      {(showCreateModal || editingDriver) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingDriver ? 'Edit Driver' : 'Create Driver'}
              </h2>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingDriver(null)
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={editingDriver ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.first_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.last_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.license_number}
                    onChange={(e) => setFormData(prev => ({ ...prev, license_number: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">License Class *</label>
                  <select
                    className="form-select"
                    value={formData.license_class}
                    onChange={(e) => setFormData(prev => ({ ...prev, license_class: e.target.value as any }))}
                    required
                  >
                    {LICENSE_CLASS_OPTIONS.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status || 'available'}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {DRIVER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">License Expiry</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.license_expiry || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, license_expiry: e.target.value || undefined }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.hire_date || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, hire_date: e.target.value || undefined }))}
                  />
                </div>
              </div>
              
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingDriver(null)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingDriver ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '12px' }}>×</button>
        </div>
      )}
    </div>
  )
}