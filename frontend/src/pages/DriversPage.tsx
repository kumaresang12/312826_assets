import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_drivers, create_driver, update_driver, delete_driver } from '../api-client'
import type { DriverResponse, DriverCreateRequest, DriverUpdateRequest, DriverListParams } from '../types'
import { DRIVER_STATUS_OPTIONS } from '../types'

export default function DriversPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<DriverListParams>({})
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingDriver, setEditingDriver] = useState<DriverResponse | null>(null)
  const [createForm, setCreateForm] = useState<DriverCreateRequest>({
    first_name: '',
    last_name: '',
    license_number: '',
    phone: '',
    email: '',
    status: 'active'
  })
  const [editForm, setEditForm] = useState<DriverUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const initialFilters: DriverListParams = {}
    const status = params.get('status')
    if (status && DRIVER_STATUS_OPTIONS.includes(status as any)) {
      initialFilters.status = status as any
    }
    setFilters(initialFilters)
  }, [location.search])

  useEffect(() => {
    const loadDrivers = async () => {
      try {
        setLoading(true)
        const data = await get_drivers(filters)
        setDrivers(data.data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadDrivers()
  }, [filters])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDriver = await create_driver(createForm)
      setDrivers([...drivers, newDriver])
      setCreateModalOpen(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        license_number: '',
        phone: '',
        email: '',
        status: 'active'
      })
      setToast('Driver created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (driver: DriverResponse) => {
    setEditingDriver(driver)
    setEditForm({
      first_name: driver.first_name,
      last_name: driver.last_name,
      license_number: driver.license_number,
      license_class: driver.license_class || undefined,
      license_expiry: driver.license_expiry || undefined,
      phone: driver.phone,
      email: driver.email,
      hire_date: driver.hire_date || undefined,
      status: driver.status
    })
    setEditModalOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDriver) return
    try {
      const updated = await update_driver(editingDriver.id, editForm)
      setDrivers(drivers.map(d => d.id === updated.id ? updated : d))
      setEditModalOpen(false)
      setEditingDriver(null)
      setToast('Driver updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (driver: DriverResponse) => {
    if (!window.confirm('Are you sure you want to delete this driver?')) return
    try {
      await delete_driver(driver.id)
      setDrivers(drivers.filter(d => d.id !== driver.id))
      setToast('Driver deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (driver: DriverResponse, status: string) => {
    try {
      const updated = await update_driver(driver.id, { status: status as any })
      setDrivers(drivers.map(d => d.id === updated.id ? updated : d))
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns = [
    { key: 'first_name' as keyof DriverResponse, header: 'First Name' },
    { key: 'last_name' as keyof DriverResponse, header: 'Last Name' },
    { key: 'license_number' as keyof DriverResponse, header: 'License Number' },
    { key: 'phone' as keyof DriverResponse, header: 'Phone' },
    { key: 'email' as keyof DriverResponse, header: 'Email' },
    {
      key: 'license_expiry' as keyof DriverResponse,
      header: 'License Expiry',
      render: (value: any) => value ? new Date(value).toLocaleDateString() : 'N/A'
    },
    {
      key: 'status' as keyof DriverResponse,
      header: 'Status',
      render: (value: any, row: DriverResponse) => (
        <select
          className={`pill pill-${value}`}
          value={value}
          onChange={e => handleStatusUpdate(row, e.target.value)}
        >
          {DRIVER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id' as keyof DriverResponse,
      header: 'Actions',
      render: (_value: any, row: DriverResponse) => (
        <div className="table-actions">
          <button className="btn btn-secondary btn-icon" onClick={() => navigate(`/drivers/${row.id}`)}>
            👁
          </button>
          <button className="btn btn-secondary btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn btn-danger btn-icon" onClick={() => handleDelete(row)}>
            🗑
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Drivers</h3>
          <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
            + Add Driver
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All statuses</option>
                {DRIVER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={filters.available_only || false}
                  onChange={e => setFilters({ ...filters, available_only: e.target.checked || undefined })}
                />
                Available Only
              </label>
            </div>
          </div>

          {error && <div className="error">{error}</div>}
          
          <DataTable
            data={drivers}
            columns={columns}
            loading={loading}
            emptyMessage="No drivers found"
          />
        </div>
      </div>

      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Driver</h3>
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.license_number}
                    onChange={e => setCreateForm({ ...createForm, license_number: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Class</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.license_class || ''}
                    onChange={e => setCreateForm({ ...createForm, license_class: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Expiry</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.license_expiry || ''}
                    onChange={e => setCreateForm({ ...createForm, license_expiry: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.hire_date || ''}
                    onChange={e => setCreateForm({ ...createForm, hire_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={e => setCreateForm({ ...createForm, status: e.target.value as any })}
                  >
                    {DRIVER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Driver
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Driver</h3>
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={e => setEditForm({ ...editForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={e => setEditForm({ ...editForm, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.license_number || ''}
                    onChange={e => setEditForm({ ...editForm, license_number: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Class</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.license_class || ''}
                    onChange={e => setEditForm({ ...editForm, license_class: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Expiry</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.license_expiry || ''}
                    onChange={e => setEditForm({ ...editForm, license_expiry: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.hire_date || ''}
                    onChange={e => setEditForm({ ...editForm, hire_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    {DRIVER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Driver
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}