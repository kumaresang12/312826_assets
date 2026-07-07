import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { OrderResponse, OrderListParams, CreateOrderRequest, UpdateOrderRequest, PatientResponse, EncounterResponse, ORDER_TYPE_OPTIONS, ORDER_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'
import { get_orders, create_order, update_order, get_patients, get_encounters } from '../api-client'

function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [encounters, setEncounters] = useState<EncounterResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<OrderListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateOrderRequest>({
    patient_id: '',
    encounter_id: '',
    type: 'lab',
    description: '',
    priority: 'routine',
    status: 'ordered'
  })
  const [editForm, setEditForm] = useState<UpdateOrderRequest | null>(null)

  useEffect(() => {
    loadOrders()
    loadPatients()
    loadEncounters()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const response = await get_orders(filters)
      setOrders(response.orders)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients()
      setPatients(response.patients)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  const loadEncounters = async () => {
    try {
      const response = await get_encounters()
      setEncounters(response.encounters)
    } catch (err) {
      console.error('Failed to load encounters:', err)
    }
  }

  const handlePatientFilter = (patientId: string) => {
    setFilters(prev => ({ ...prev, patient_id: patientId === 'all' ? undefined : patientId }))
  }

  const handleEncounterFilter = (encounterId: string) => {
    setFilters(prev => ({ ...prev, encounter_id: encounterId === 'all' ? undefined : encounterId }))
  }

  const handleTypeFilter = (selectedTypes: string[]) => {
    setFilters(prev => ({ ...prev, type: selectedTypes.length === 0 ? undefined : selectedTypes }))
  }

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ ...prev, status: status === 'all' ? undefined : status }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newOrder = await create_order(createForm)
      setOrders(prev => [...prev, newOrder])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        encounter_id: '',
        type: 'lab',
        description: '',
        priority: 'routine',
        status: 'ordered'
      })
      setToast('Order created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingOrder || !editForm) return
    try {
      const updatedOrder = await update_order(editingOrder.id, editForm)
      setOrders(prev => prev.map(order => order.id === editingOrder.id ? updatedOrder : order))
      setEditingOrder(null)
      setEditForm(null)
      setToast('Order updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (order: OrderResponse, newStatus: string) => {
    try {
      const updatedOrder = await update_order(order.id, { ...order, status: newStatus as any })
      setOrders(prev => prev.map(o => o.id === order.id ? updatedOrder : o))
      setToast('Order status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (order: OrderResponse) => {
    setEditingOrder(order)
    setEditForm(order)
  }

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId)
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown'
  }

  const getEncounterDisplay = (encounterId: string) => {
    const encounter = encounters.find(e => e.id === encounterId)
    if (!encounter) return 'Unknown'
    const patientName = getPatientName(encounter.patient_id)
    return `${encounter.encounter_number || encounter.id.slice(0, 8)} - ${patientName} (${new Date(encounter.scheduled_date).toLocaleDateString()})`
  }

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order Number' },
    {
      key: 'patient_id',
      header: 'Patient Name',
      render: (value) => getPatientName(String(value))
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { key: 'description', header: 'Description' },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
        >
          {ORDER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'provider_name', header: 'Provider' },
    {
      key: 'created_at',
      header: 'Created Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Order
        </button>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select className="select" onChange={(e) => handlePatientFilter(e.target.value)}>
            <option value="all">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.last_name}, {patient.first_name} ({patient.mrn})
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Encounter</label>
          <select className="select" onChange={(e) => handleEncounterFilter(e.target.value)}>
            <option value="all">All Encounters</option>
            {encounters.map(encounter => (
              <option key={encounter.id} value={encounter.id}>
                {getEncounterDisplay(encounter.id)}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <div className="checkbox-group">
            {ORDER_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  id={`type-${type}`}
                  onChange={(e) => {
                    const currentTypes = filters.type || []
                    const newTypes = e.target.checked
                      ? [...currentTypes, type]
                      : currentTypes.filter(t => t !== type)
                    handleTypeFilter(newTypes)
                  }}
                />
                <label htmlFor={`type-${type}`} className="checkbox-label">{type}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" onChange={(e) => handleStatusFilter(e.target.value)}>
            <option value="all">All</option>
            {ORDER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        emptyMessage="No orders found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Order</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select
                      className="select"
                      required
                      value={createForm.patient_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, patient_id: e.target.value }))}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.last_name}, {patient.first_name} ({patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Encounter</label>
                    <select
                      className="select"
                      required
                      value={createForm.encounter_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, encounter_id: e.target.value }))}
                    >
                      <option value="">Select Encounter</option>
                      {encounters.map(encounter => (
                        <option key={encounter.id} value={encounter.id}>
                          {getEncounterDisplay(encounter.id)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select
                      className="select"
                      required
                      value={createForm.type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, type: e.target.value as any }))}
                    >
                      {ORDER_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                      className="select"
                      value={createForm.priority}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                    >
                      {PRIORITY_OPTIONS.map(priority => (
                        <option key={priority} value={priority}>{priority}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label required">Description</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={createForm.description}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider Name</label>
                    <input
                      type="text"
                      className="input"
                      value={createForm.provider_name || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, provider_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={createForm.status}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {ORDER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Instructions</label>
                    <textarea
                      className="textarea"
                      value={createForm.instructions || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, instructions: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingOrder && editForm && (
        <div className="modal-overlay" onClick={() => setEditingOrder(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Order</h2>
              <button className="modal-close" onClick={() => setEditingOrder(null)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Patient</label>
                    <select
                      className="select"
                      required
                      value={editForm.patient_id}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, patient_id: e.target.value } : null)}
                    >
                      <option value="">Select Patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.last_name}, {patient.first_name} ({patient.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Encounter</label>
                    <select
                      className="select"
                      required
                      value={editForm.encounter_id}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, encounter_id: e.target.value } : null)}
                    >
                      <option value="">Select Encounter</option>
                      {encounters.map(encounter => (
                        <option key={encounter.id} value={encounter.id}>
                          {getEncounterDisplay(encounter.id)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select
                      className="select"
                      required
                      value={editForm.type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, type: e.target.value as any } : null)}
                    >
                      {ORDER_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                      className="select"
                      value={editForm.priority}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, priority: e.target.value as any } : null)}
                    >
                      {PRIORITY_OPTIONS.map(priority => (
                        <option key={priority} value={priority}>{priority}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label required">Description</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={editForm.description}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider Name</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.provider_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, provider_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                    >
                      {ORDER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Instructions</label>
                    <textarea
                      className="textarea"
                      value={editForm.instructions || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, instructions: e.target.value } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingOrder(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default OrdersPage