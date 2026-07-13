import { useState, useEffect } from 'react'
import { get_maintenance_records, create_maintenance_record, update_maintenance_record, delete_maintenance_record, get_vehicles } from '../api-client'
import type { MaintenanceResponse, MaintenanceRequest, MaintenanceListParams, VehicleResponse } from '../types'
import { MAINTENANCE_TYPE_OPTIONS, MAINTENANCE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function MaintenancePage() {
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceResponse[]>([])
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingMaintenance, setEditingMaintenance] = useState<MaintenanceResponse | null>(null)
  const [filters, setFilters] = useState<MaintenanceListParams>({})
  const [toast, setToast] = useState<string | null>(null)

  const [formData, setFormData] = useState<MaintenanceRequest>({
    vehicle_id: '',
    maintenance_type: 'preventive',
    description: '',
    priority: 'medium',
    status: 'scheduled',
    scheduled_date: undefined,
    estimated_cost: undefined,
    technician_notes: undefined
  })

  const loadMaintenanceRecords = async (params: MaintenanceListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_maintenance_records(params)
      setMaintenanceRecords(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadVehicles = async () => {
    try {
      const response = await get_vehicles()
      setVehicles(response.items)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    loadMaintenanceRecords(filters)
  }, [filters])

  useEffect(() => {
    loadVehicles()
  }, [])

  const handleFilterChange = (key: keyof MaintenanceListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newMaintenance = await create_maintenance_record(formData)
      setMaintenanceRecords(prev => [newMaintenance, ...prev])
      setShowCreateModal(false)
      setFormData({
        vehicle_id: '',
        maintenance_type: 'preventive',
        description: '',
        priority: 'medium',
        status: 'scheduled',
        scheduled_date: undefined,
        estimated_cost: undefined,
        technician_notes: undefined
      })
      setToast('Maintenance record created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingMaintenance) return
    try {
      const updatedMaintenance = await update_maintenance_record(editingMaintenance.id, formData)
      setMaintenanceRecords(prev => prev.map(m => m.id === editingMaintenance.id ? updatedMaintenance : m))
      setEditingMaintenance(null)
      setToast('Maintenance record updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this maintenance record?')) return
    try {
      await delete_maintenance_record(id)
      setMaintenanceRecords(prev => prev.filter(m => m.id !== id))
      setToast('Maintenance record deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (maintenance: MaintenanceResponse) => {
    setFormData({
      vehicle_id: maintenance.vehicle_id,
      maintenance_type: maintenance.maintenance_type,
      description: maintenance.description,
      priority: maintenance.priority,
      status: maintenance.status,
      scheduled_date: maintenance.scheduled_date,
      estimated_cost: maintenance.estimated_cost,
      technician_notes: maintenance.technician_notes
    })
    setEditingMaintenance(maintenance)
  }

  const getVehiclePlate = (id: string) => {
    const vehicle = vehicles.find(v => v.id === id)
    return vehicle ? vehicle.license_plate : id
  }

  const columns: Column<MaintenanceResponse>[] = [
    { 
      key: 'vehicle_id', 
      header: 'Vehicle',
      render: (value) => getVehiclePlate(String(value))
    },
    { 
      key: 'maintenance_type', 
      header: 'Type',
      render: (value) => <span style={{ textTransform: 'capitalize' }}>{String(value)}</span>
    },
    { key: 'description', header: 'Description' },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => <span className={`priority-pill priority-${value}`}>{String(value)}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { 
      key: 'scheduled_date', 
      header: 'Scheduled Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'N/A'
    },
    { 
      key: 'estimated_cost', 
      header: 'Est. Cost',
      render: (value) => value ? `$${Number(value).toFixed(2)}` : 'N/A'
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
        <h1 className="page-title">Maintenance</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Maintenance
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
              {MAINTENANCE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">Vehicle</label>
            <select 
              className="filter-select"
              value={filters.vehicle_id || ''}
              onChange={(e) => handleFilterChange('vehicle_id', e.target.value)}
            >
              <option value="">All Vehicles</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.license_plate}
                </option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select 
              className="filter-select"
              value={filters.maintenance_type || ''}
              onChange={(e) => handleFilterChange('maintenance_type', e.target.value)}
            >
              <option value="">All</option>
              {MAINTENANCE_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          
          <button className="btn btn-secondary" onClick={() => loadMaintenanceRecords(filters)}>
            🔄 Refresh
          </button>
        </div>

        {loading && <div className="loading-spinner"></div>}
        {error && <div className="toast error">{error}</div>}
        
        <DataTable data={maintenanceRecords} columns={columns} />
      </div>

      {(showCreateModal || editingMaintenance) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingMaintenance ? 'Edit Maintenance Record' : 'Create Maintenance Record'}
              </h2>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingMaintenance(null)
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={editingMaintenance ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Vehicle *</label>
                  <select
                    className="form-select"
                    value={formData.vehicle_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, vehicle_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.license_plate} - {vehicle.make} {vehicle.model}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Maintenance Type *</label>
                  <select
                    className="form-select"
                    value={formData.maintenance_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, maintenance_type: e.target.value as any }))}
                    required
                  >
                    {MAINTENANCE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    required
                    placeholder="Describe the maintenance work needed..."
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={formData.priority || 'medium'}
                    onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as any }))}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status || 'scheduled'}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {MAINTENANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Scheduled Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formData.scheduled_date || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduled_date: e.target.value || undefined }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Estimated Cost</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={formData.estimated_cost || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, estimated_cost: e.target.value ? Number(e.target.value) : undefined }))}
                    min="0"
                    placeholder="0.00"
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Technician Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.technician_notes || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, technician_notes: e.target.value || undefined }))}
                    placeholder="Technical notes or observations..."
                  />
                </div>
              </div>
              
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingMaintenance(null)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingMaintenance ? 'Update' : 'Create'}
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