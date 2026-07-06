import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_drivers, 
  create_driver, 
  update_driver, 
  delete_driver 
} from '../api-client'
import type { 
  DriverResponse, 
  DriverListParams, 
  CreateDriverInput,
  DriverStatus
} from '../types'
import { DRIVER_STATUS_OPTIONS } from '../types'

function DriversPage() {
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<DriverListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingDriver, setEditingDriver] = useState<DriverResponse | null>(null)
  const [form, setForm] = useState<CreateDriverInput>({
    name: '',
    employee_id: '',
    license_number: '',
    phone: '',
    status: 'active'
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadDrivers = async (params: DriverListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_drivers(params)
      setDrivers(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDrivers(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof DriverListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingDriver) {
        const updated = await update_driver(editingDriver.id, form)
        setDrivers(prev => prev.map(d => d.id === updated.id ? updated : d))
        setToast('Driver updated successfully')
      } else {
        const created = await create_driver(form)
        setDrivers(prev => [...prev, created])
        setToast('Driver created successfully')
      }
      setShowModal(false)
      setEditingDriver(null)
      setForm({
        name: '',
        employee_id: '',
        license_number: '',
        phone: '',
        status: 'active'
      })
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (driver: DriverResponse) => {
    setEditingDriver(driver)
    setForm({
      name: driver.name,
      employee_id: driver.employee_id,
      license_number: driver.license_number,
      license_expiry: driver.license_expiry,
      phone: driver.phone,
      email: driver.email,
      status: driver.status,
      hire_date: driver.hire_date,
      notes: driver.notes
    })
    setShowModal(true)
  }

  const handleDelete = async (driver: DriverResponse) => {
    if (window.confirm(`Delete driver ${driver.name}?`)) {
      try {
        await delete_driver(driver.id)
        setDrivers(prev => prev.filter(d => d.id !== driver.id))
        setToast('Driver deleted successfully')
      } catch (error) {
        setToast((error as Error).message)
      }
    }
  }

  const formatStatus = (status: DriverStatus) => {
    return (
      <span className={`status-pill status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    )
  }

  const formatDate = (date: string | undefined) => {
    return date ? new Date(date).toLocaleDateString() : ''
  }

  const columns: Column<DriverResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { 
      key: 'name', 
      header: 'Name',
      render: (value) => <strong>{value}</strong>
    },
    { key: 'license_number', header: 'License' },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'status', 
      header: 'Status', 
      render: (value) => formatStatus(value as DriverStatus) 
    },
    { 
      key: 'license_expiry', 
      header: 'License Expiry', 
      render: (value) => formatDate(value as string) 
    },
    { 
      key: 'hire_date', 
      header: 'Hire Date', 
      render: (value) => formatDate(value as string) 
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Drivers</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search drivers..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {DRIVER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="actions">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setEditingDriver(null)
            setForm({
              name: '',
              employee_id: '',
              license_number: '',
              phone: '',
              status: 'active'
            })
            setShowModal(true)
          }}
        >
          ➕ Add Driver
        </button>
        <button 
          className="btn btn-secondary"
          onClick={() => loadDrivers(filters)}
        >
          🔄 Refresh
        </button>
      </div>

      <DataTable
        data={drivers}
        columns={columns}
        onEdit={handleEdit}
        onDelete={handleDelete}
        loading={loading}
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingDriver ? 'Edit Driver' : 'Add Driver'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employee ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.employee_id}
                    onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.license_number}
                    onChange={(e) => setForm(prev => ({ ...prev, license_number: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Expiry</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.license_expiry || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, license_expiry: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'active'}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as DriverStatus }))}
                  >
                    {DRIVER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.hire_date || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, hire_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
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
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default DriversPage